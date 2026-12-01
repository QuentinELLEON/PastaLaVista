import type { DraftStatus } from '@pastalavista/shared';
import type {
  AuthSession,
  Category,
  Customer,
  Kiosk,
  KioskLoginSession,
  KitchenTicket,
  Order,
  OrderDraft,
  Payment,
  Product,
  SavedPaymentMethod,
} from '../entities';

// Contrat commun à toutes les implémentations (mémoire aujourd'hui, SQL demain) :
// méthodes asynchrones, objets simples renvoyés par COPIE, jamais de type propre au stockage.

export interface CategoryRepository {
  list(): Promise<Category[]>;
}

export interface ProductRepository {
  list(): Promise<Product[]>;
  findById(id: string): Promise<Product | null>;
}

export interface CustomerRepository {
  findById(id: string): Promise<Customer | null>;
}

export interface SavedPaymentMethodRepository {
  findByCustomerId(customerId: string): Promise<SavedPaymentMethod | null>;
}

export interface KioskRepository {
  findById(id: string): Promise<Kiosk | null>;
}

export interface OrderDraftRepository {
  /** Lève DuplicateKeyError si l'identifiant, le code ou le jeton existe déjà. */
  create(draft: OrderDraft): Promise<OrderDraft>;
  findById(id: string): Promise<OrderDraft | null>;
  findByToken(token: string): Promise<OrderDraft | null>;
  findByCode(code: string): Promise<OrderDraft | null>;
  findLatestAccountDraft(
    customerId: string,
    loginSessionId: string,
    now: string,
  ): Promise<OrderDraft | null>;
  /**
   * Remplace le brouillon seulement si son statut stocké vaut `expectedStatus`
   * (verrou optimiste : empêche deux bornes de récupérer ou de payer le même brouillon).
   * La révision permet de refuser aussi une modification qui conserve le statut.
   * Renvoie null si le brouillon n'existe pas ou si le statut ou la révision ont changé.
   */
  update(
    draft: OrderDraft,
    expectedStatus: DraftStatus,
    expectedRevision?: number,
  ): Promise<OrderDraft | null>;
}

export interface OrderRepository {
  create(order: Order): Promise<Order>;
  findById(id: string): Promise<Order | null>;
  countByCustomerId(customerId: string): Promise<number>;
  /** Au plus `limit` commandes du client, de la plus récente à la plus ancienne. */
  listRecentByCustomerId(customerId: string, limit: number): Promise<Order[]>;
  /** Séquence des numéros de commande (séquence SQL plus tard). */
  nextNumber(): Promise<number>;
}

export interface PaymentRepository {
  create(payment: Payment): Promise<Payment>;
  findByOrderId(orderId: string): Promise<Payment | null>;
}

export interface KitchenQueueRepository {
  enqueue(ticket: KitchenTicket): Promise<KitchenTicket>;
  /** Tickets dans l'ordre d'arrivée. */
  list(): Promise<KitchenTicket[]>;
}

export interface KioskLoginSessionRepository {
  create(session: KioskLoginSession): Promise<KioskLoginSession>;
  findById(id: string): Promise<KioskLoginSession | null>;
  confirm(id: string, customerId: string): Promise<KioskLoginSession | null>;
  remove(id: string): Promise<void>;
}

export interface AuthSessionRepository {
  create(session: AuthSession): Promise<AuthSession>;
  findByToken(token: string): Promise<AuthSession | null>;
}

export interface FavoriteRepository {
  list(customerId: string): Promise<FavoriteDishDto[]>;
  add(customerId: string, key: string, favorite: FavoriteDishDto): Promise<void>;
  remove(customerId: string, key: string): Promise<void>;
}

export interface Repositories {
  categories: CategoryRepository;
  products: ProductRepository;
  customers: CustomerRepository;
  savedPaymentMethods: SavedPaymentMethodRepository;
  kiosks: KioskRepository;
  orderDrafts: OrderDraftRepository;
  orders: OrderRepository;
  payments: PaymentRepository;
  kitchenQueue: KitchenQueueRepository;
  kioskLoginSessions: KioskLoginSessionRepository;
  authSessions: AuthSessionRepository;
  favorites: FavoriteRepository;
}
import type { FavoriteDishDto } from '@pastalavista/shared';
