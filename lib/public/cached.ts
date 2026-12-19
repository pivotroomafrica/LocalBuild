import { cache } from "react";
import { unstable_cache, updateTag } from "next/cache";
import { createAnonClient } from "@/lib/supabase/anon";
import { createServiceRoleClient } from "@/lib/supabase/service";
import { describeSupabaseError } from "@/lib/supabase/errors";
import { PUBLIC_EXPERTS_TAG } from "@/lib/public/cache-tags";
import {
  fetchPublicExpertDirectory,
  fetchPublicExpertProfile,
  getExpertCategories,
  type PublicDirectoryCard,
  type PublicProfileData,
} from "@/lib/public/data";

/**
 * Shared server-side cache for PUBLIC expert data (V2, section 6).
 *
 * The directory and published profiles are identical for every visitor,
 * so they are loaded once with a cookie-less server client and shared
 * across requests for up to PUBLIC_EXPERTS_REVALIDATE_SECONDS. Anything
 * that changes a public profile calls invalidatePublicExperts(), so edits,
 * publishing and suspensions show up on the next request rather than
 * after the window. Nothing user-specific ever goes through this cache.
 *
 * Failed loads throw inside the cached function (so a failure is never
 * cached) and are converted to an empty/not-found result outside it.
 */
const PUBLIC_EXPERTS_REVALIDATE_SECONDS = 600;

/**
 * Since v3 (migration 078) visitors can't call the expert functions with
 * the public key: experts are shown only after login. The shared cache is
 * filled on the server with the service key instead, and only pages that
 * require login show names/profiles (logged-out pages get photos only,
 * via getExpertFacesForRequest). Falls back to the public key where no
 * service key is configured (local previews before 078 is applied).
 */
function expertDataClient() {
  return process.env.SUPABASE_SERVICE_ROLE_KEY ? createServiceRoleClient() : createAnonClient();
}

const loadDirectory = unstable_cache(
  async () => fetchPublicExpertDirectory(expertDataClient()),
  ["public-expert-directory"],
  { revalidate: PUBLIC_EXPERTS_REVALIDATE_SECONDS, tags: [PUBLIC_EXPERTS_TAG] },
);

const loadProfile = unstable_cache(
  async (slug: string) => fetchPublicExpertProfile(expertDataClient(), slug),
  ["public-expert-profile"],
  { revalidate: PUBLIC_EXPERTS_REVALIDATE_SECONDS, tags: [PUBLIC_EXPERTS_TAG] },
);

/** Per-request memoized on top of the shared cache: the (public) layout's
 * search modal/footer and the page itself both read the directory. */
export const getDirectoryForRequest = cache(async (): Promise<PublicDirectoryCard[]> => {
  try {
    return await loadDirectory();
  } catch (error) {
    console.error(`getDirectoryForRequest: ${describeSupabaseError(error)}`);
    return [];
  }
});

/** Photos only (no names, slugs or links) for the logged-out face strips
 * on the waitlist and sign-in pages. */
export const getExpertFacesForRequest = cache(async (limit: number): Promise<string[]> => {
  const experts = await getDirectoryForRequest();
  return experts
    .map((expert) => expert.photoUrl)
    .filter((url): url is string => Boolean(url))
    .slice(0, limit);
});

export const getPublicProfileForRequest = cache(async (slug: string): Promise<PublicProfileData | null> => {
  try {
    return await loadProfile(slug);
  } catch (error) {
    console.error(`getPublicProfileForRequest: ${describeSupabaseError(error)}`);
    return null;
  }
});

const loadCategoryNames = unstable_cache(
  async () => (await getExpertCategories(expertDataClient())).map((category) => category.name),
  ["public-expert-categories"],
  { revalidate: PUBLIC_EXPERTS_REVALIDATE_SECONDS, tags: [PUBLIC_EXPERTS_TAG] },
);

// Active categories are readable by visitors since migration 047a, so
// they share the same cache as the directory.
export const getCategoryNamesForRequest = cache(async (): Promise<string[]> => {
  try {
    return await loadCategoryNames();
  } catch (error) {
    console.error(`getCategoryNamesForRequest: ${describeSupabaseError(error)}`);
    return [];
  }
});

/** Call from any Server Action that changes what a public profile shows
 * (publish/unpublish/suspend/restore, profile/photo/expertise/pricing
 * edits). updateTag expires the cache immediately (read-your-writes). */
export function invalidatePublicExperts() {
  updateTag(PUBLIC_EXPERTS_TAG);
}
