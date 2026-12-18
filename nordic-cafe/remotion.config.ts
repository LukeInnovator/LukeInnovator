import fs from 'fs';
import {Config} from '@remotion/cli/config';
// Cloud container: use its pre-installed Chromium with software GL. On a normal PC Remotion picks its own browser and the GPU.
if (fs.existsSync('/opt/pw-browsers/chromium')) {
  Config.setBrowserExecutable('/opt/pw-browsers/chromium');
  Config.setChromiumOpenGlRenderer('swangle');
}
