import './styles.css';
import { GameApp } from './core/GameApp';

const gameCanvas = document.getElementById('game-canvas') as HTMLCanvasElement;
const radarCanvas = document.getElementById('radar-canvas') as HTMLCanvasElement;

const app = new GameApp(gameCanvas, radarCanvas);
void app.start();

(window as unknown as { __SLINGSHOT_APP__?: GameApp }).__SLINGSHOT_APP__ = app;
