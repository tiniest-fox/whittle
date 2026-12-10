export type Category =
  | { readonly kind: "physical"; readonly shelf: string }
  | { readonly kind: "digital"; readonly downloadUrl: string }
  | { readonly kind: "service"; readonly hours: number }
  | { readonly kind: "bundle"; readonly items: ReadonlyArray<string> }

export const categoryLabel = (category: Category): string => {
  switch (category.kind) {
    case "physical":
      return `shelf ${category.shelf}`
    case "digital":
      return "download"
    case "service":
      return `${category.hours}h`
    case "bundle":
      return `${category.items.length} items`
  }
}

export const needsShipping = (category: Category): boolean => category.kind === "physical"

const internalLabel = (category: Category): string => category.kind

export const labels = (categories: ReadonlyArray<Category>): ReadonlyArray<string> =>
  categories.map(internalLabel)
