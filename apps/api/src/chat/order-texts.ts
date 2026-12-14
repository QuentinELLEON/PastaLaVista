import type { Locale } from '@pastalavista/shared';

// Réponses aux commandes. Les textes russes sont à faire relire par un locuteur natif.

export interface OrderTexts {
  confirmAdd: string;
  confirmRemove: string;
  whichOne: string;
  /** « {list} » : les choix possibles. */
  choose: string;
  needSauce: string;
  needPasta: string;
  wholeDishesOnly: string;
  /** « {list} », « {code} » et « {total} » sont remplacés. */
  added: string;
  removed: string;
  notInOrder: string;
  noDraft: string;
  lastItem: string;
  closed: string;
}

export const ORDER_TEXTS: Record<Locale, OrderTexts> = {
  fr: {
    confirmAdd: 'Pour confirmer, touchez « Ajouter à la commande ».',
    confirmRemove: 'Confirmez le retrait ci-dessous.',
    whichOne:
      'Je ne sais pas de quel plat vous parlez. Dites-moi son nom, ou demandez-moi d’abord une proposition.',
    choose: 'Lequel voulez-vous ? {list}.',
    needSauce: 'Avec quelle sauce ? {list}.',
    needPasta: 'Avec quelles pâtes ? {list}.',
    wholeDishesOnly:
      'Je ne retire que des plats, des boissons ou des desserts entiers. Pour la garniture, refaites le plat.',
    added: 'Ajouté : {list}. Code à présenter à la borne : {code} (total {total}).',
    removed: 'Retiré : {list}. Code : {code} (total {total}).',
    notInOrder: 'Il n’y a rien de tel dans votre commande préparée.',
    noDraft: 'Je n’ai pas encore de commande préparée pour vous.',
    lastItem:
      'C’est le seul article : la commande préparée reste inchangée. Ignorez son code si vous n’en voulez plus.',
    closed: 'Cette commande ne peut plus être modifiée ici. Faites le changement à la borne.',
  },
  en: {
    confirmAdd: 'To confirm, tap “Add to order”.',
    confirmRemove: 'Confirm the removal below.',
    whichOne:
      'I do not know which dish you mean. Tell me its name, or ask me for a suggestion first.',
    choose: 'Which one would you like? {list}.',
    needSauce: 'With which sauce? {list}.',
    needPasta: 'With which pasta? {list}.',
    wholeDishesOnly:
      'I can only remove whole dishes, drinks or desserts. To change a topping, build the plate again.',
    added: 'Added: {list}. Code to show at the kiosk: {code} (total {total}).',
    removed: 'Removed: {list}. Code: {code} (total {total}).',
    notInOrder: 'There is nothing like that in your prepared order.',
    noDraft: 'I have no prepared order for you yet.',
    lastItem:
      'That is the only item, so the prepared order is unchanged. Ignore its code if you no longer want it.',
    closed: 'This order can no longer be changed here. Please change it at the kiosk.',
  },
  ru: {
    confirmAdd: 'Для подтверждения нажмите «Добавить в заказ».',
    confirmRemove: 'Подтвердите удаление ниже.',
    whichOne: 'Не понимаю, о каком блюде речь. Назовите его или сначала попросите предложение.',
    choose: 'Что именно? {list}.',
    needSauce: 'С каким соусом? {list}.',
    needPasta: 'С какой пастой? {list}.',
    wholeDishesOnly:
      'Я убираю только целые блюда, напитки или десерты. Чтобы изменить добавки, соберите блюдо заново.',
    added: 'Добавлено: {list}. Код для киоска: {code} (итого {total}).',
    removed: 'Убрано: {list}. Код: {code} (итого {total}).',
    notInOrder: 'В подготовленном заказе такого нет.',
    noDraft: 'У меня пока нет подготовленного для вас заказа.',
    lastItem:
      'Это единственная позиция, поэтому заказ не изменён. Если он не нужен, просто не используйте код.',
    closed: 'Этот заказ здесь уже не изменить. Внесите изменения на киоске.',
  },
};
