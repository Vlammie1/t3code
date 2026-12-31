import { useGT } from "gt-react";
import { useState } from "react";

import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { SettingsRow } from "../components/settings/settingsLayout";
import {
  useScopedSettings,
  useUpdateScopedSettings,
} from "../components/settings/useScopedSettings";

/** With a Deepgram key the composer's microphone writes while you talk. */
export function LiveDictationSetting() {
  const gt = useGT();
  const saved = Boolean(useScopedSettings((settings) => settings.cloudSpeechCredentials.deepgram));
  const updateSettings = useUpdateScopedSettings();
  const [draft, setDraft] = useState("");
  const save = (key: string) => {
    updateSettings({ cloudSpeechCredentials: { deepgram: key } });
    setDraft("");
  };
  return (
    <SettingsRow
      serverScoped
      title={gt`Live dictation with Deepgram`}
      description={
        saved
          ? gt`The microphone writes along while you talk.`
          : gt`Add a Deepgram key and the microphone writes along while you talk.`
      }
      control={
        <form
          className="flex items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            if (draft.trim() !== "") save(draft.trim());
          }}
        >
          <Input
            type="password"
            autoComplete="off"
            aria-label={gt`Deepgram key`}
            placeholder={saved ? gt`Key saved` : gt`Deepgram key`}
            value={draft}
            onChange={(event) => setDraft(event.currentTarget.value)}
          />
          {saved && draft === "" ? (
            <Button type="button" size="sm" variant="outline" onClick={() => save("")}>
              {gt`Remove`}
            </Button>
          ) : (
            <Button type="submit" size="sm" disabled={draft.trim() === ""}>
              {gt`Save`}
            </Button>
          )}
        </form>
      }
    />
  );
}
