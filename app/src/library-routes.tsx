/** Shared by the server-backed and in-browser apps. */
import { lazy } from "react";
import { Route } from "react-router-dom";
import { CreateRedirect } from "@/components/create-panel";

const LibraryPage = lazy(() => import("@/routes/library").then((m) => ({ default: m.LibraryPage })));
const SfxLibraryPage = lazy(() => import("@/routes/sfx-library").then((m) => ({ default: m.SfxLibraryPage })));
const SpeechLibraryPage = lazy(() => import("@/routes/speech-library").then((m) => ({ default: m.SpeechLibraryPage })));
const ProjectsPage = lazy(() => import("@/routes/projects").then((m) => ({ default: m.ProjectsPage })));
const TrashPage = lazy(() => import("@/routes/trash").then((m) => ({ default: m.TrashPage })));
const SoundDetailPage = lazy(() => import("@/routes/sound-detail").then((m) => ({ default: m.SoundDetailPage })));
/* The keys keep All and Music apart, so each one opens and is left on its own. */
export const libraryRoutes = (
  <>
    <Route path="/create" element={<CreateRedirect />} />
    <Route path="/library" element={<LibraryPage key="all" />} />
    <Route path="/library/sfx" element={<SfxLibraryPage />} />
    <Route path="/library/music" element={<LibraryPage key="music" category="music" />} />
    <Route path="/library/speech" element={<SpeechLibraryPage />} />
    <Route path="/projects" element={<ProjectsPage />} />
    <Route path="/sounds/:id" element={<SoundDetailPage />} />
    <Route path="/trash" element={<TrashPage />} />
  </>
);
