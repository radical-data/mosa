export interface CollectionPresentationLeadImage {
  sourceId: string;
  file: string;
}

export interface CollectionPresentationConfig {
  contextualArticles?: Record<string, string[]>;
  featuredItems?: { objectId: string; articleId: string }[];
  leadImages?: Record<string, CollectionPresentationLeadImage>;
  galleryOnlySourceIds?: string[];
}

export interface PresentationImage {
  image: { file: string };
  source: { id: string; kind: string };
}

export interface ResolvedCollectionPresentation<TImage extends PresentationImage> {
  imagesByObjectId: Map<string, TImage[]>;
}

export function resolveCollectionPresentation<TImage extends PresentationImage>(
  config: CollectionPresentationConfig,
  objectIds: readonly string[],
  depictingGalleries: ReadonlyMap<string, readonly TImage[]>,
): ResolvedCollectionPresentation<TImage> {
  const knownObjectIds = new Set(objectIds);
  const imagesByObjectId = new Map<string, TImage[]>();
  for (const objectId of objectIds) {
    const gallery = [...(depictingGalleries.get(objectId) ?? [])].sort(
      (a, b) =>
        Number(b.source.kind === "photograph") - Number(a.source.kind === "photograph") ||
        a.source.id.localeCompare(b.source.id) ||
        a.image.file.localeCompare(b.image.file),
    );
    imagesByObjectId.set(objectId, gallery);
  }

  for (const [objectId, leadImage] of Object.entries(config.leadImages ?? {})) {
    if (!knownObjectIds.has(objectId)) {
      throw new Error(
        `Collection presentation leadImages contains unknown object "${objectId}"; correct the key in src/content/collection-presentation.json or add the object under collection/objects/.`,
      );
    }

    const gallery = imagesByObjectId.get(objectId) ?? [];
    const leadIndex = gallery.findIndex(
      ({ image, source }) => source.id === leadImage.sourceId && image.file === leadImage.file,
    );
    if (leadIndex < 0) {
      throw new Error(
        `Collection presentation lead image for "${objectId}" (source "${leadImage.sourceId}", file "${leadImage.file}") is not in that object's depicting gallery; check the source's depicts relationship and image file in src/content/collection-presentation.json.`,
      );
    }
    const [selectedLead] = gallery.splice(leadIndex, 1);
    if (selectedLead) gallery.unshift(selectedLead);
  }

  return { imagesByObjectId };
}

/** Editorial reading links do not classify items or transfer article claims. */
export function validateEditorialPresentation(
  config: CollectionPresentationConfig,
  objectIds: readonly string[],
  articleIds: readonly string[],
) {
  const objects = new Set(objectIds);
  const articles = new Set(articleIds);
  const check = (objectId: string, articleId: string) => {
    if (!objects.has(objectId)) throw new Error(`Unknown presentation item: ${objectId}`);
    if (!articles.has(articleId)) throw new Error(`Unknown presentation article: ${articleId}`);
  };
  for (const [articleId, ids] of Object.entries(config.contextualArticles ?? {})) {
    if (!articles.has(articleId)) throw new Error(`Unknown presentation article: ${articleId}`);
    for (const id of ids) check(id, articleId);
  }
  for (const entry of config.featuredItems ?? []) check(entry.objectId, entry.articleId);
}

/** Keep the chosen opening order, then include every directly authored item. */
export function selectFeaturedItems(
  selected: { objectId: string; articleId: string }[],
  articles: { id: string; subjects?: { type: string; id: string }[] }[],
) {
  const result = [...selected];
  const seen = new Set(result.map((entry) => entry.objectId));
  for (const article of [...articles].sort((a, b) => a.id.localeCompare(b.id))) {
    for (const subject of article.subjects ?? []) {
      if (subject.type !== "object" || seen.has(subject.id)) continue;
      result.push({ objectId: subject.id, articleId: article.id });
      seen.add(subject.id);
    }
  }
  return result;
}
