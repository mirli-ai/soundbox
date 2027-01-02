# Make your first sound

In this tutorial you install Mirli, download one sound-effects model, and turn the sentence "rusty metal gate
creaking open, wind outside" into a ten-second WAV file on your computer.

You need:

| Need | Amount |
|---|---|
| Download | The app, plus about 1.6 GB for the model |
| Memory | 2.4 GB of video memory, or the same amount of free system memory (RAM) on a computer without a graphics card |
| Time | About ten minutes, most of it the download |

If you are not sure your computer qualifies, check the [system requirements](./REQUIREMENTS.md) first.

## Install Mirli

Download the installer from the [Mirli download page](https://mirli.app/download/), which picks the right one for
your system. Linux packages are on the [latest release](https://github.com/mirli-ai/soundbox/releases/latest)
page. Mirli used to be called Soundbox, and the installed app still has that name.

**Windows:**

1. Run `Mirli_<VERSION>_x64-setup.exe`, where `<VERSION>` is the version number in the file you downloaded.
2. The installer is not signed yet, so Windows may warn you. In the **Windows protected your PC** dialog, click **More info**, and then click **Run anyway**.

**macOS:**

1. Open the `.dmg` file and drag **Soundbox** to **Applications**.
2. Open **Soundbox**.

**Linux:**

1. In your file manager, open the properties of the `.AppImage` file and allow it to run as a program.
2. Double-click the `.AppImage` file.

Mirli opens with the **Set up Mirli** dialog:

![The Set up Mirli dialog on its first step, Where it runs, with On this computer selected and the Skip setup and Next buttons](../site/public/docs/start/setup.webp)

If Mirli does not open, see [Mirli does not start](./TROUBLESHOOTING.md#mirli-does-not-start).

## Skip the setup questions

- In the **Set up Mirli** dialog, click **Skip setup**.

The dialog closes and you see the home page with the message **No models installed yet**.

## Open the sidebar

- At the top left of the page, next to the back arrow, click the sidebar button.

The sidebar opens and shows the name of each page.

## Download the sound-effects model

1. In the sidebar, click **Models**.

   The **Models** page lists the models you can download:

   ![The Models page with the sidebar open and a Download button in each model's row, Stable Audio 3.0 SFX first](../site/public/docs/start/models.webp)

2. In the row for **Stable Audio 3.0 SFX (audio.cpp)**, click **Download**.

   A progress bar appears in the row, with how much has arrived and the time left.

3. Wait until the row says **Installed** and shows **Load**:

   ![The Stable Audio 3.0 SFX row with the status Installed and a Load button](../site/public/docs/start/installed.webp)

If the row shows an error instead, see [A model does not download](./TROUBLESHOOTING.md#a-model-does-not-download).

## Make the sound

1. In the sidebar, click **Create**.
2. Click the **SFX** tab. The box at the top shows **Stable Audio 3.0 SFX** as the model.
3. In the prompt box, enter `rusty metal gate creaking open, wind outside`.

   ![The Create panel on the SFX tab with the prompt entered and the Generate button, next to an empty list of sounds](../site/public/docs/start/create.webp)

4. Click **Generate**.

   **Generate** shows the progress. The first time, Mirli also loads the model into memory, so this sound takes longer
   than the ones after it.

When it finishes, the sound appears at the top of the list as **rusty metal gate creaking open**:

![The new sound rusty metal gate creaking open at the top of the SFX list](../site/public/docs/start/first-sound.webp)

Click the row to hear it. If a red card appears instead, its title says what went wrong; find it in
[Troubleshoot Mirli](./TROUBLESHOOTING.md).

## Find the file

1. In the row for the new sound, click **More actions** (**⋯**).
2. Select **Open in File Explorer** on Windows, **Open in Finder** on a Mac, or **Open in file manager** on Linux.

   ![The More actions menu for the new sound, with Download, Open in Finder and Delete among its commands](../site/public/docs/start/sound-menu.webp)

Your file manager opens at the WAV file. It is in the `sounds` folder inside a folder named `.mirli` in
your home folder; on Windows that is `C:\Users\<YOU>\.mirli\sounds`, where `<YOU>` is your user name.

## What's next

- [Install a model](./MODELS.md) for music and speech.
- [Models by task](./MODELS-BY-TASK.md) to pick the right model for what you want to make.
- [Make sound effects](./GENERATING-SFX.md) to change the duration, make variations, and keep the best take.
