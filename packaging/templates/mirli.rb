cask "mirli" do
  arch arm: "aarch64", intel: "x64"

  version "{{version}}"
  sha256 arm:   "{{macArm.sha256}}",
         intel: "{{macIntel.sha256}}"

  url "https://github.com/mirli-ai/soundbox/releases/download/v#{version}/Mirli_#{version}_#{arch}.dmg"
  name "Mirli"
  desc "Sound effect, music and speech generator"
  homepage "https://mirli.app/"

  livecheck do
    url :url
    strategy :github_latest
  end

  auto_updates true
  depends_on :macos

  app "Soundbox.app"

  uninstall quit: "audio.soundbox.desktop"

  zap trash: [
    "~/Library/Application Support/audio.soundbox.desktop",
    "~/Library/Caches/audio.soundbox.desktop",
    "~/Library/HTTPStorages/audio.soundbox.desktop",
    "~/Library/Preferences/audio.soundbox.desktop.plist",
    "~/Library/Saved Application State/audio.soundbox.desktop.savedState",
    "~/Library/WebKit/audio.soundbox.desktop",
  ]
end
