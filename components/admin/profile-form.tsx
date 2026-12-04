"use client";

import { useActionState } from "react";
import { Area, Chips, FolderTabs, IMG, Status, Text, Upload, type Values } from "@/components/admin/fields";
import { saveProfile, type SaveResult } from "@/lib/actions/profile";

type Props = { values: Values; skills: string[]; bank: string[]; uploads: boolean };

export function ProfileForm({ values, skills, bank, uploads }: Props) {
  const [state, action, pending] = useActionState<SaveResult, FormData>(saveProfile, undefined);
  return (
    <form action={action} className="grid gap-6 max-w-2xl">
      <FolderTabs
        label="Profile section"
        tabs={[
          { title: "Hero", body: (
            <>
              <Text name="name" label="Name" v={values} required />
              <Text name="role" label="Role line (hero)" v={values} required />
              <Text name="intro" label="Intro (hero line under the name)" v={values} required />
              <Text name="availability" label="Availability" v={values} required />
            </>
          ) },
          { title: "About", body: (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="location" label="Location" v={values} required />
                <Text name="timezone" label="Time zone (IANA)" v={values} required />
              </div>
              <Text name="education" label="Education" v={values} required />
              <Area name="bio" label="Bio, About page (blank line between paragraphs)" v={values} rows={8} />
              <Area name="bioShort" label="Short bio (meta description, llms.txt)" v={values} rows={3} />
              <Area name="taglines" label="Taglines, one per line, in order (warning labels, portrait notes, footer, prompt)" v={values} rows={8} />
              <Chips name="skills" label="Skills (tech chips and About gauges)" initial={skills} bank={bank} max={8} note="Picked from the stack of your projects, so every chip lights up work. Order = display order." />
            </>
          ) },
          { title: "Files", body: (
            <>
              <Upload name="portraitKey" kind="portrait" label="Portrait" hint="JPG, PNG or WebP under 10 MB." accept={IMG} initial={values.portraitKey} enabled={uploads} />
              <Text name="portraitAlt" label="Portrait alt text" v={values} />
              <Upload name="resumeKey" kind="resume" label="Résumé (PDF)" hint="One PDF under 10 MB." accept="application/pdf" initial={values.resumeKey} enabled={uploads} />
            </>
          ) },
          { title: "Contact", body: (
            <>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="email" label="Email" v={values} type="email" required />
                <Text name="phone" label="Phone (stored, not shown)" v={values} type="tel" />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                <Text name="githubUrl" label="GitHub URL" v={values} type="url" />
                <Text name="linkedinUrl" label="LinkedIn URL" v={values} type="url" />
                <Text name="xUrl" label="X URL" v={values} type="url" />
                <Text name="instagramUrl" label="Instagram URL" v={values} type="url" />
              </div>
            </>
          ) },
        ]}
      />
      <div className="flex items-center gap-4 flex-wrap">
        <button type="submit" disabled={pending} className="bt go">{pending ? "Saving…" : "Save"}</button>
        <Status state={state} />
      </div>
    </form>
  );
}
