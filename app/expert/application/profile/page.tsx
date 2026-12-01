import { createClient } from "@/lib/supabase/server";
import { ensureExpertProfileDraft } from "@/lib/expert/actions";
import { getActiveExpertCategories, getExpertApplicationData, getExpertPhotoUrl } from "@/lib/expert/data";
import { ExpertApplicationNav } from "@/components/layout/ExpertApplicationNav";
import { APPLICATION_FORM_ID, IdentityStepForm } from "@/components/expert/OnboardingStepForms";
import { LiveProfilePreview } from "@/components/expert/LiveProfilePreview";
import { previewValuesFrom } from "@/components/expert/previewValues";
import { PhotoUpload } from "@/components/expert/PhotoUpload";
import { nameDefaults } from "@/lib/auth/names";

export default async function ExpertApplicationProfilePage({ searchParams }: PageProps<"/expert/application/profile">) {
  const expertProfile = await ensureExpertProfileDraft();
  const supabase = await createClient();
  const [photoUrl, { saved }, { data: account }, categories, data] = await Promise.all([
    getExpertPhotoUrl(supabase, expertProfile.profile_image_path),
    searchParams,
    supabase.from("profiles").select("full_name, first_name, last_name").eq("id", expertProfile.user_id).maybeSingle(),
    getActiveExpertCategories(supabase),
    getExpertApplicationData(supabase, expertProfile.user_id, expertProfile),
  ]);
  const fullName = account?.full_name ?? "";

  return (
    <div>
      <ExpertApplicationNav current="/expert/application/profile" />
      <div className="app-split">
        <div className="stack" style={{ gap: 24 }}>
          <div className="stack" style={{ gap: 6 }}>
            <h1 className="ws-h1">Introduce yourself</h1>
            <p className="muted" style={{ margin: 0, maxWidth: "62ch" }}>
              Step 1 of 3 · about 3 minutes. This is the first thing clients see: your photo, your name and the work
              you&apos;re known for. Nothing goes public until our team has approved it.
            </p>
          </div>

          <div className="oq">
            <div className="oq-head">
              <span className="oq-n num" aria-hidden="true">
                01
              </span>
              <span className="oq-label">
                Add a clear photo of your face
                <span className="muted"> · optional</span>
              </span>
            </div>
            <p className="oq-hint">Profiles with a real photo get booked far more often.</p>
            <PhotoUpload currentPhotoUrl={photoUrl} />
          </div>

          <IdentityStepForm profile={expertProfile} names={nameDefaults(account ?? {})} saved={saved === "1"} />
        </div>
        <LiveProfilePreview
          formId={APPLICATION_FORM_ID}
          saved={previewValuesFrom(expertProfile, fullName, data?.categoryIds ?? [])}
          photoUrl={photoUrl}
          categories={categories}
        />
      </div>
    </div>
  );
}
