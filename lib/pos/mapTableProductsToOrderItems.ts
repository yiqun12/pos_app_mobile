import type { OrderItem } from "@/components/seats/types";
import {
  cartItemToEditableSelections,
  getCartProductKey,
} from "@/lib/pos/orderTransforms";
import { resolveMenuImageUrl } from "@/lib/pos/menuTransforms";
import type { GlobalCustomization, MenuItem } from "@/types/menu";

export function mapTableProductsToOrderItems(
  parsed: any[],
  availableMenuItems: MenuItem[],
  globalCustomizations: GlobalCustomization[]
): OrderItem[] {
  return parsed.map((item: any) => {
    const priceVal = item.subtotal ?? item.price;
    const price = typeof priceVal === "number" ? priceVal : parseFloat(priceVal || "0");
    const count = item.count;
    const menuItem = availableMenuItems.find((candidate) => candidate.id === item.id);
    const editableSelections = cartItemToEditableSelections({
      product: item,
      menuItem,
      globalCustomizations,
    });

    return {
      id: getCartProductKey(item),
      menuItemId: item.id,
      name:
        item.CHI && item.CHI !== item.name
          ? `${item.name} / ${item.CHI}`
          : item.name || "Untitled",
      rawName: item.name,
      nameCN: item.CHI,
      price,
      quantity: typeof item.quantity === "number" ? item.quantity : 1,
      count,
      imageUrl: resolveMenuImageUrl(item.imageUrl, item.image),
      attributesArr: item.attributesArr,
      attributeSelected: item.attributeSelected,
      selectedOptions:
        editableSelections.selectedOptions.length > 0
          ? editableSelections.selectedOptions
          : undefined,
      selectedIngredients:
        editableSelections.selectedIngredients.length > 0
          ? editableSelections.selectedIngredients
          : undefined,
      selectedGlobalCustomizations:
        editableSelections.selectedGlobalCustomizations.length > 0
          ? editableSelections.selectedGlobalCustomizations
          : undefined,
      isTableItem: Boolean(item.isTableItem),
      tableRemarks: item.tableRemarks,
      tableTimingStartedAt: item.tableTimingStartedAt,
      tableTimingEndedAt: item.tableTimingEndedAt,
      notes: item.tableRemarks,
    } as OrderItem;
  });
}
