import type { DraftTools } from './domain/ports/draft-tools';
import type { MenuSource } from './domain/ports/menu-source';
import type { ChatEngine, Clock, IdGenerator } from './domain/ports/system';
import type { Repositories } from './domain/ports/repositories';
import { AcpAgent } from './acp/acp-agent';
import { AuthService, type AuthPolicy } from './domain/services/auth-service';
import { CatalogService } from './domain/services/catalog-service';
import { DraftLifecycle } from './domain/services/draft-lifecycle';
import { FavoriteService } from './domain/services/favorite-service';
import { KitchenService } from './domain/services/kitchen-service';
import { OrderDraftService, type DraftPolicy } from './domain/services/order-draft-service';
import { PaymentService } from './domain/services/payment-service';
import { RuleBasedChatEngine } from './chat/rule-based-chat-engine';
import { McpAssistantClient } from './infrastructure/mcp/mcp-assistant-client';
import { createMemoryRepositories } from './infrastructure/memory';
import { MemoryConversationStore } from './infrastructure/memory/conversation-store';
import { cryptoIdGenerator, systemClock } from './infrastructure/system/system';
import { createMcpServer } from './mcp/server';

export interface Container {
  catalog: CatalogService;
  drafts: OrderDraftService;
  payments: PaymentService;
  kitchen: KitchenService;
  auth: AuthService;
  favorites: FavoriteService;
  chat: ChatEngine;
  /** Le même assistant, vu par le protocole ACP. */
  acp: AcpAgent;
}

export interface ContainerOptions {
  policy: DraftPolicy & AuthPolicy;
  /** Surcharges pour les tests ou pour brancher d'autres implémentations. */
  repositories?: Repositories;
  clock?: Clock;
  ids?: IdGenerator;
  chatEngine?: ChatEngine;
  /** Menu lu et commandes préparées par l'assistant ; par défaut, les outils MCP. */
  menuSource?: MenuSource;
  draftTools?: DraftTools;
}

/**
 * COMPOSITION ROOT : le seul fichier qui connaît les implémentations concrètes.
 * Pour passer à une base de données, remplacer `createMemoryRepositories()` par des dépôts SQL
 * respectant les mêmes interfaces (voir docs/migration-base-de-donnees.md).
 */
export function createContainer(options: ContainerOptions): Container {
  const repositories = options.repositories ?? createMemoryRepositories();
  const clock = options.clock ?? systemClock;
  const ids = options.ids ?? cryptoIdGenerator;

  const catalog = new CatalogService(repositories.categories, repositories.products);
  const lifecycle = new DraftLifecycle(repositories.orderDrafts, clock);

  const drafts = new OrderDraftService({
    drafts: repositories.orderDrafts,
    customers: repositories.customers,
    kiosks: repositories.kiosks,
    catalog,
    lifecycle,
    clock,
    ids,
    policy: { ttlMinutes: options.policy.ttlMinutes },
  });
  const tools = new McpAssistantClient(() =>
    createMcpServer({ catalog, drafts }, (error) => console.error('erreur d’outil MCP', error)),
  );
  const assistant = () =>
    new RuleBasedChatEngine(
      options.menuSource ?? tools,
      options.draftTools ?? tools,
      new MemoryConversationStore(clock, ids),
    );

  const chat = options.chatEngine ?? assistant();

  return {
    chat,
    acp: new AcpAgent(chat, clock, ids),
    catalog,
    favorites: new FavoriteService(repositories.favorites, catalog, ids),
    drafts,
    payments: new PaymentService({
      drafts: repositories.orderDrafts,
      orders: repositories.orders,
      payments: repositories.payments,
      kitchenQueue: repositories.kitchenQueue,
      kiosks: repositories.kiosks,
      savedPaymentMethods: repositories.savedPaymentMethods,
      catalog,
      lifecycle,
      clock,
      ids,
    }),
    kitchen: new KitchenService(repositories.kitchenQueue),
    auth: new AuthService({
      customers: repositories.customers,
      authSessions: repositories.authSessions,
      loginSessions: repositories.kioskLoginSessions,
      kiosks: repositories.kiosks,
      orders: repositories.orders,
      savedPaymentMethods: repositories.savedPaymentMethods,
      clock,
      ids,
      policy: {
        mockAuthEnabled: options.policy.mockAuthEnabled,
        loginSessionTtlSeconds: options.policy.loginSessionTtlSeconds,
      },
    }),
  };
}
