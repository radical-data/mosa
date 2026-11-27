import presentation from "../content/collection-presentation.json";
import { buildCatalogueHolders, buildCatalogueItems } from "./catalogue-browse";
import {
  articlePublications,
  collectionHolders,
  collectionRecords,
  sourceRecords,
} from "./collection";

import { selectFeaturedItems } from "./collection-presentation";

const featuredOrder = new Map(
  selectFeaturedItems(presentation.featuredItems, articlePublications).map((entry, index) => [
    entry.objectId,
    index,
  ]),
);

export type { CatalogueDetail, CatalogueHolder, CatalogueItem } from "./catalogue-browse";

export const catalogueHolders = buildCatalogueHolders(collectionHolders);
export const catalogueItems = buildCatalogueItems(
  collectionRecords,
  sourceRecords,
  collectionHolders,
  presentation.galleryOnlySourceIds,
).map((item) => ({
  ...item,
  featuredOrder: item.section === "objects" ? featuredOrder.get(item.id) : undefined,
}));
