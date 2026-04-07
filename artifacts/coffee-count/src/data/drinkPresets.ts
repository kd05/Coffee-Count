import { DrinkPreset } from "@/src/types";

export const DRINK_PRESETS: DrinkPreset[] = [
  { id: "espresso", label: "Espresso", caffeinemg: 64, icon: "espresso" },
  { id: "americano", label: "Americano", caffeinemg: 128, icon: "coffee" },
  { id: "latte", label: "Latte", caffeinemg: 128, icon: "cafe" },
  { id: "cappuccino", label: "Cappuccino", caffeinemg: 128, icon: "cafe" },
  { id: "cold_brew", label: "Cold Brew", caffeinemg: 200, icon: "water" },
  { id: "pour_over", label: "Pour Over", caffeinemg: 150, icon: "filter" },
  { id: "drip", label: "Drip Coffee", caffeinemg: 95, icon: "coffee" },
  { id: "macchiato", label: "Macchiato", caffeinemg: 128, icon: "cafe" },
  { id: "flat_white", label: "Flat White", caffeinemg: 130, icon: "cafe" },
  { id: "mocha", label: "Mocha", caffeinemg: 175, icon: "cafe" },
  { id: "cortado", label: "Cortado", caffeinemg: 64, icon: "espresso" },
  { id: "custom", label: "Custom", caffeinemg: 95, icon: "add" },
];

export const getDrinkPreset = (id: string): DrinkPreset => {
  return (
    DRINK_PRESETS.find((p) => p.id === id) ?? {
      id: "custom",
      label: "Coffee",
      caffeinemg: 95,
      icon: "coffee",
    }
  );
};

export const getDrinkLabel = (id: string): string => {
  return getDrinkPreset(id).label;
};
