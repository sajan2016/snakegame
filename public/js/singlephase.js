import GameScene from './MainScene.js';

const config={
    width:640,
    height:640,
    type:Phaser.AUTO,
    parent:'phaser-game',
    scene:[GameScene]
}

new Phaser.Game(config);