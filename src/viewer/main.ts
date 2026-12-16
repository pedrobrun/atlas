import { renderIcons } from './icons.ts';
import { wireSearch } from './find.ts';
import { buildScene, frameFocus, introCamera, tick } from './scene.ts';
import { applyState } from './nav.ts';
import { wirePanels } from './panels.ts';
import { wirePicking } from './pick.ts';
import { wireChat } from './chat.ts';

renderIcons();
wireSearch();
wirePanels();
wirePicking();
wireChat();

buildScene();
applyState(true);
frameFocus();
introCamera();
tick();
