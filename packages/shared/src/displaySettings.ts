import { z } from 'zod';
import { contentShape, dialogueShape, presentationShape } from './adaptation';
import { localeSchema } from './schemas';

/** Origine d'un réglage demandé : choisi par le client, ou deviné puis accepté par lui. */
export const SETTING_ORIGINS = ['explicit', 'accepted'] as const;
export type SettingOrigin = (typeof SETTING_ORIGINS)[number];

/** Liste FERMÉE des réglages d'écran qu'on peut demander ; tout autre champ est refusé. */
const displaySettingsShape = {
  highContrast: presentationShape.highContrast,
  density: presentationShape.density,
  journey: dialogueShape.journey.extract(['guided']),
  showDescriptions: contentShape.showDescriptions,
  showNutrition: contentShape.showNutrition,
  textScale: presentationShape.textScale,
  theme: presentationShape.theme,
  language: localeSchema,
};

export const displaySettingsSchema = z.strictObject(displaySettingsShape).partial();
export type DisplaySettings = z.infer<typeof displaySettingsSchema>;
export type DisplaySettingName = keyof DisplaySettings;
export const DISPLAY_SETTING_NAMES = Object.keys(displaySettingsShape) as DisplaySettingName[];

const atLeastOneSetting = displaySettingsSchema.refine(
  (settings) => Object.values(settings).some((value) => value !== undefined),
  { message: 'Aucun réglage demandé' },
);

/** Demande venue de l'extérieur (assistant, panneau de développement) : à valider à la frontière. */
export const displayRequestSchema = z.strictObject({
  settings: atLeastOneSetting,
  origin: z.enum(SETTING_ORIGINS),
});
export type DisplayRequest = z.infer<typeof displayRequestSchema>;

/** Réglages joints à une réponse de l'assistant : demandés par le client, ou devinés. */
export const CHAT_SETTING_ORIGINS = ['explicit', 'inferred'] as const;
export const chatSettingsSchema = z.strictObject({
  settings: atLeastOneSetting,
  origin: z.enum(CHAT_SETTING_ORIGINS),
});
export type ChatSettingsDto = z.infer<typeof chatSettingsSchema>;
