export type FoodTendency = 'vegetarian' | 'meat';

export interface ProductAffinity {
  targetId: string;
  categoryId: string | null;
  tendency: FoodTendency | null;
  protein: boolean;
}
