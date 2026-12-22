import Snake from './Snake.js';

export default class GameScene extends Phaser.Scene {
    create() {
        this.createGrassBoard();
        this.snake = new Snake(this);

        // Clean up keyboard listeners when the scene shuts down / restarts
        this.events.once('shutdown', () => {
            this.input.keyboard.off('keydown', this.snake.onKeyDown);
        });
    }

 preload() {
    const makePngDataUrl = (w, h, pixels, palette) => {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        pixels.forEach((row, y) => {
            [...row].forEach((ch, x) => {
                if (palette[ch]) {
                    ctx.fillStyle = palette[ch];
                    ctx.fillRect(x, y, 1, 1);
                }
            });
        });
        return canvas.toDataURL('image/png');
    };

    const appleUrl = makePngDataUrl(16, 16, [
        '.......BB.......',
        '.......BB.GGG...',
        '........BGGGG...',
        '....RRRRBRR.....',
        '..RRRRRRRRRRRR..',
        '.RRWWWRRRRRRRRR.',
        '.RRWWRRRRRRRRRR.',
        'RRRRRRRRRRRRRRRR',
        'RRRRRRRRRRRRRRRR',
        'RRRRRRRRRRRRRRDR',
        'RRRRRRRRRRRRRRDR',
        '.RRRRRRRRRRRRDR.',
        '.RRRRRRRRRRRDRR.',
        '..RRRRRRRRRDRR..',
        '...RRRRR.RRRR...',
        '................'
    ], { R: '#e63946', D: '#a4161a', W: '#ffb3c1', B: '#6b4423', G: '#2a9d8f' });

    const headUrl = makePngDataUrl(16, 16, [
        '....GGGGGGGGGGGG',
        '..GGGGGGGGGGGGGG',
        '.GGGGGGGGGGGGGGG',
        '.GGWWGGGGGGGGGGG',
        'GGGWWBGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGGGGGGGGGGGGGG',
        'GGGWWBGGGGGGGGGG',
        '.GGWWGGGGGGGGGGG',
        '.GGGGGGGGGGGGGGG',
        '..GGGGGGGGGGGGGG',
        '....GGGGGGGGGGGG'
    ], { G: '#2b9348', W: '#ffffff', B: '#111111' });

    const bodyUrl = makePngDataUrl(16, 16, [
        '................',
        '.GGGGGGGGGGGGGG.',
        'GGGGLLLLLLLLGGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGLLLLLLLLLLGGG',
        'GGGGLLLLLLLLGGGG',
        '.GGGGGGGGGGGGGG.',
        '................'
    ], { G: '#2b9348', L: '#55a630' });

    const tongueUrl = makePngDataUrl(9, 8, [
        '.........',
        'RR.......',
        '.RR......',
        '..RRRRRRR',
        '..RRRRRRR',
        '.RR......',
        'RR.......',
        '.........'
    ], { R: '#ff2a55' });

     const tailUrl = makePngDataUrl(16, 16, [
        '................',
        '.............GGG',
        '..........GGGLLG',
        '.......GGGLLLLLG',
        '.....GGLLLLLLLLG',
        '...GGLLLLLLLLLLG',
        '..GLLLLLLLLLLLLG',
        '.GLLLLLLLLLLLLLG',
        '.GLLLLLLLLLLLLLG',
        '..GLLLLLLLLLLLLG',
        '...GGLLLLLLLLLLG',
        '.....GGLLLLLLLLG',
        '.......GGGLLLLLG',
        '..........GGGLLG',
        '.............GGG',
        '................'
    ], { G: '#2b9348', L: '#55a630' });

    this.load.image('snakeTail', tailUrl);
    this.load.image('apple', appleUrl);
    this.load.image('snakeHead', headUrl);
    this.load.image('snakeBody', bodyUrl);
    this.load.image('tongue', tongueUrl);
}


    createGrassBoard() {
        const tileSize = 16;
        const width = this.game.config.width;
        const height = this.game.config.height;
        const cols = Math.ceil(width / tileSize);
        const rows = Math.ceil(height / tileSize);

        const g = this.add.graphics();
        for (let row = 0; row < rows; row++) {
            for (let col = 0; col < cols; col++) {
                const isEven = (row + col) % 2 === 0;
                g.fillStyle(isEven ? 0xaad751 : 0xa2d149, 1);
                g.fillRect(col * tileSize, row * tileSize, tileSize, tileSize);
            }
        }
        g.setDepth(-1);
    }

    update(time) {
        this.snake.update(time);
    }
}
