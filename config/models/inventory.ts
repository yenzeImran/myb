// config/models/inventory.ts
import { z } from "zod";
import { ModelDefinition } from "@/lib/model-registry";

export const inventoryModel: ModelDefinition = {
  key: "inventory",
  label: "Inventory",
  description: "Track stock levels, warehouses, and valuations.",
  category: "operations",
  icon: "Boxes",
  routes: [
    { path: "/inventory/products", component: "ProductList" },
    { path: "/inventory/stock", component: "StockTake" },
  ],
  navItems: [
    { label: "Products", href: "/inventory/products", icon: "Package" },
  ],
  // Optional: Prisma models this module depends on
  prismaModels: ["Product", "Warehouse", "StockMovement"],
  // Optional: validation for model-specific settings
  settingsSchema: z.object({
    valuationMethod: z.enum(["FIFO", "weightedAverage"]).default("FIFO"),
  }),
};