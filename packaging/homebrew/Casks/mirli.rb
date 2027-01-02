cask "mirli" do
  arch arm: "aarch64", intel: "x64"

  version "0.11.1"
  sha256 arm:   "fbf44a130da52c1fb01ee2e21596faba7f307489f1c5e5ea69f5e57a72383b49",
         intel: "d8123985a7c1d8b94e8c096b22d70769eff234114f9e13d22e24aab751b9ec45"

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
