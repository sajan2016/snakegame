const DIFFICULTY_SETTINGS = {
    easy:   { label: 'Easy',   interval: 150 },
    medium: { label: 'Medium', interval: 100 },
    hard:   { label: 'Hard',   interval: 60  }
};

export default class Snake {
    constructor(scene) {
        this.scene = scene;
        this.lastMoveTime = 0;

        const diffKey = (window.GAME_DIFFICULTY || 'medium').toLowerCase();
        const diff = DIFFICULTY_SETTINGS[diffKey] || DIFFICULTY_SETTINGS.medium;
        this.difficultyKey = diffKey;
        this.difficultyLabel = diff.label;
        this.moveInterval = diff.interval;

        this.tileSize = 16;
        this.direction = Phaser.Math.Vector2.LEFT;
        this.canChangeDirection = true;
        this.isDead = false;
        this.score = 0;

        // Track best score per difficulty in Phaser's scene registry (no localStorage)
        const bestKey = `bestScore_${this.difficultyKey}`;
        this.bestKey = bestKey;
        this.highScore = this.scene.registry.get(bestKey) || 0;
        this.body = [];

        const width = Math.floor((this.scene.game.config.width / 2) / this.tileSize) * this.tileSize;
        const height = Math.floor((this.scene.game.config.height / 2) / this.tileSize) * this.tileSize;

        // Live Score, Best Score & Difficulty HUD
        this.scoreText = this.scene.add.text(
            10,
            8,
            `Score: 0   Best: ${this.highScore}   [${this.difficultyLabel}]`,
            {
                fontFamily: 'Arial, sans-serif',
                fontSize: '16px',
                fontStyle: 'bold',
                color: '#ffffff',
                stroke: '#1b4332',
                strokeThickness: 3
            }
        ).setDepth(5);

        // Head sprite (centered origin 0.5 so rotation stays aligned in the grid cell)
        const head = this.scene.add.sprite(
            width + this.tileSize / 2,
            height + this.tileSize / 2,
            'snakeHead'
        ).setDepth(2);
        this.body.push(head);

        // Flickering red tongue
        this.tongue = this.createTongue();
        this.syncTongueTransform();

        // Apple sprite
        this.apple = this.scene.add.sprite(0, 0, 'apple').setOrigin(0).setDepth(1);
        this.positionApple();

        this.onKeyDown = e => this.keydown(e);
        scene.input.keyboard.on('keydown', this.onKeyDown);

        // Flicker every 260ms
        this.tongueTimer = scene.time.addEvent({
            delay: 260,
            loop: true,
            callback: () => {
                if (!this.tongue || this.isDead) return;
                const show = !this.tongue.visible;
                this.tongue.setVisible(show);
                if (show) {
                    this.tongue.setScale(Phaser.Math.FloatBetween(0.7, 1.25), 1);
                }
            }
        });
    }

    playSound(type) {
        const ctx = this.scene.sound?.context;
        if (!ctx) return;

        if (ctx.state === 'suspended') {
            ctx.resume();
        }

        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.connect(gain);
        gain.connect(ctx.destination);

        if (type === 'eat') {
            osc.type = 'sine';
            osc.frequency.setValueAtTime(520, now);
            osc.frequency.exponentialRampToValueAtTime(880, now + 0.09);
            gain.gain.setValueAtTime(0.15, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
            osc.start(now);
            osc.stop(now + 0.1);
        } else if (type === 'turn') {
            osc.type = 'triangle';
            osc.frequency.setValueAtTime(220, now);
            gain.gain.setValueAtTime(0.05, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);
            osc.start(now);
            osc.stop(now + 0.04);
        } else if (type === 'gameover') {
            osc.type = 'sawtooth';
            osc.frequency.setValueAtTime(300, now);
            osc.frequency.linearRampToValueAtTime(90, now + 0.45);
            gain.gain.setValueAtTime(0.18, now);
            gain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
            osc.start(now);
            osc.stop(now + 0.48);
        }
    }

    createTongue() {
        if (this.scene.textures.exists('tongue')) {
            return this.scene.add.sprite(0, 0, 'tongue').setOrigin(1, 0.5).setDepth(1);
        }

        const key = 'snakeTongueTex';
        if (!this.scene.textures.exists(key)) {
            const g = this.scene.make.graphics({ add: false });
            g.fillStyle(0xff2a55, 1);
            g.fillRect(0, 3, 7, 2);
            g.fillRect(6, 1, 3, 2);
            g.fillRect(6, 5, 3, 2);
            g.generateTexture(key, 9, 8);
            g.destroy();
        }
        return this.scene.add.sprite(0, 0, key).setOrigin(1, 0.5).setDepth(1);
    }

    syncTongueTransform() {
        const head = this.body[0];
        const angle = head.angle;
        const offset = this.tileSize / 2 + 1;

        let tx = head.x;
        let ty = head.y;

        if (this.direction === Phaser.Math.Vector2.LEFT)  tx -= offset;
        if (this.direction === Phaser.Math.Vector2.RIGHT) tx += offset;
        if (this.direction === Phaser.Math.Vector2.UP)    ty -= offset;
        if (this.direction === Phaser.Math.Vector2.DOWN)  ty += offset;

        this.tongue.setPosition(tx, ty);
        this.tongue.setAngle(angle);
    }

    updateTailTexture() {
        if (this.body.length <= 1) return;

        for (let i = 1; i < this.body.length - 1; i++) {
            if (this.body[i].texture.key !== 'snakeBody') {
                this.body[i].setTexture('snakeBody');
            }
            this.body[i].setAngle(0);
        }

        const tail = this.body[this.body.length - 1];
        const beforeTail = this.body[this.body.length - 2];

        if (tail.texture.key !== 'snakeTail') {
            tail.setTexture('snakeTail');
        }

        const dx = tail.x - beforeTail.x;
        const dy = tail.y - beforeTail.y;

        if (dx < 0) tail.setAngle(0);
        else if (dx > 0) tail.setAngle(180);
        else if (dy < 0) tail.setAngle(90);
        else if (dy > 0) tail.setAngle(-90);
    }

    positionApple() {
        const maxCols = Math.floor(this.scene.game.config.width / this.tileSize);
        const maxRows = Math.floor(this.scene.game.config.height / this.tileSize);
        let validPosition = false;

        while (!validPosition) {
            this.apple.x = Math.floor(Math.random() * maxCols) * this.tileSize;
            this.apple.y = Math.floor(Math.random() * maxRows) * this.tileSize;

            validPosition = !this.body.some(s =>
                (s.x - this.tileSize / 2) === this.apple.x &&
                (s.y - this.tileSize / 2) === this.apple.y
            );
        }
    }

    restartWithDifficulty(diffKey) {
        if (diffKey && DIFFICULTY_SETTINGS[diffKey]) {
            window.GAME_DIFFICULTY = diffKey;
        }
        this.scene.scene.restart();
    }

    keydown(event) {
        if ([32, 37, 38, 39, 40].includes(event.keyCode)) {
            event.preventDefault();
        }
        if (this.isDead) {
            if (event.keyCode === 32 || event.keyCode === 13) {
                this.restartWithDifficulty();
            } else if (event.keyCode === 49) { // '1' -> Easy
                this.restartWithDifficulty('easy');
            } else if (event.keyCode === 50) { // '2' -> Medium
                this.restartWithDifficulty('medium');
            } else if (event.keyCode === 51) { // '3' -> Hard
                this.restartWithDifficulty('hard');
            }
            return;
        }

        if (!this.canChangeDirection) return;

        switch (event.keyCode) {
            case 37: // Left
                if (this.direction !== Phaser.Math.Vector2.RIGHT && this.direction !== Phaser.Math.Vector2.LEFT) {
                    this.direction = Phaser.Math.Vector2.LEFT;
                    this.body[0].setAngle(0);
                    this.canChangeDirection = false;
                    this.playSound('turn');
                }
                break;
            case 39: // Right
                if (this.direction !== Phaser.Math.Vector2.LEFT && this.direction !== Phaser.Math.Vector2.RIGHT) {
                    this.direction = Phaser.Math.Vector2.RIGHT;
                    this.body[0].setAngle(180);
                    this.canChangeDirection = false;
                    this.playSound('turn');
                }
                break;
            case 38: // Up
                if (this.direction !== Phaser.Math.Vector2.DOWN && this.direction !== Phaser.Math.Vector2.UP) {
                    this.direction = Phaser.Math.Vector2.UP;
                    this.body[0].setAngle(90);
                    this.canChangeDirection = false;
                    this.playSound('turn');
                }
                break;
            case 40: // Down
                if (this.direction !== Phaser.Math.Vector2.UP && this.direction !== Phaser.Math.Vector2.DOWN) {
                    this.direction = Phaser.Math.Vector2.DOWN;
                    this.body[0].setAngle(-90);
                    this.canChangeDirection = false;
                    this.playSound('turn');
                }
                break;
        }
    }

    update(time) {
        if (this.isDead) return;

        if (time >= this.lastMoveTime + this.moveInterval) {
            this.lastMoveTime = time;
            this.move();
        }
    }

    move() {
        this.canChangeDirection = true;

        const headGridX = (this.body[0].x - this.tileSize / 2) + this.direction.x * this.tileSize;
        const headGridY = (this.body[0].y - this.tileSize / 2) + this.direction.y * this.tileSize;

        if (
            headGridX < 0 ||
            headGridX >= this.scene.game.config.width ||
            headGridY < 0 ||
            headGridY >= this.scene.game.config.height
        ) {
            this.gameOver();
            return;
        }

        if (this.apple.x === headGridX && this.apple.y === headGridY) {
            this.score += 1;
            this.playSound('eat');

            if (this.score > this.highScore) {
                this.highScore = this.score;
                this.scene.registry.set(this.bestKey, this.highScore);
            }
            this.scoreText.setText(
                `Score: ${this.score}   Best: ${this.highScore}   [${this.difficultyLabel}]`
            );

            const last = this.body[this.body.length - 1];
            this.body.push(
                this.scene.add.sprite(last.x, last.y, 'snakeTail').setDepth(1)
            );
            this.positionApple();
        }

        for (let i = this.body.length - 1; i > 0; i--) {
            this.body[i].x = this.body[i - 1].x;
            this.body[i].y = this.body[i - 1].y;
        }

        this.body[0].x = headGridX + this.tileSize / 2;
        this.body[0].y = headGridY + this.tileSize / 2;
        this.syncTongueTransform();
        this.updateTailTexture();

        const tail = this.body.slice(1);
        if (tail.some(s => (s.x - this.tileSize / 2) === headGridX && (s.y - this.tileSize / 2) === headGridY)) {
            this.gameOver();
        }
    }

    gameOver() {
        this.isDead = true;
        this.playSound('gameover');

        if (this.tongueTimer) this.tongueTimer.remove();
        if (this.tongue) this.tongue.setVisible(false);

        const cx = this.scene.game.config.width / 2;
        const cy = this.scene.game.config.height / 2;

        // Backdrop
        this.scene.add.rectangle(
            cx,
            cy,
            this.scene.game.config.width,
            this.scene.game.config.height,
            0x000000,
            0.65
        ).setDepth(10);

        // Title
        this.scene.add.text(cx, cy - 85, 'GAME OVER', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '36px',
            fontStyle: 'bold',
            color: '#ff4d4d',
            stroke: '#000000',
            strokeThickness: 4
        }).setOrigin(0.5).setDepth(11);

        // Score Summary
        this.scene.add.text(cx, cy - 42, `Score: ${this.score}   Best (${this.difficultyLabel}): ${this.highScore}`, {
            fontFamily: 'Arial, sans-serif',
            fontSize: '20px',
            color: '#ffffff'
        }).setOrigin(0.5).setDepth(11);

        // Difficulty Selector Label
        this.scene.add.text(cx, cy + 4, 'Select Difficulty to Play Again:', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '15px',
            color: '#cbe0d2'
        }).setOrigin(0.5).setDepth(11);

        // Interactive Difficulty Buttons (Easy / Medium / Hard)
        const modes = ['easy', 'medium', 'hard'];
        const spacing = 115;

        modes.forEach((modeKey, index) => {
            const bx = cx + (index - 1) * spacing;
            const by = cy + 44;
            const isCurrent = modeKey === this.difficultyKey;

            const btnBg = this.scene.add.rectangle(
                bx,
                by,
                100,
                34,
                isCurrent ? 0x2f5439 : 0x1b2e22,
                1
            )
                .setStrokeStyle(2, isCurrent ? 0xa7e86b : 0x456952)
                .setDepth(11)
                .setInteractive({ useHandCursor: true });

            const btnLabel = this.scene.add.text(
                bx,
                by,
                DIFFICULTY_SETTINGS[modeKey].label.toUpperCase(),
                {
                    fontFamily: 'Arial, sans-serif',
                    fontSize: '14px',
                    fontStyle: 'bold',
                    color: isCurrent ? '#a7e86b' : '#ffffff'
                }
            ).setOrigin(0.5).setDepth(12);

            btnBg.on('pointerover', () => {
                btnBg.setFillStyle(0x3a6b47);
                btnBg.setStrokeStyle(2, 0xa7e86b);
                btnLabel.setColor('#a7e86b');
            });

            btnBg.on('pointerout', () => {
                btnBg.setFillStyle(isCurrent ? 0x2f5439 : 0x1b2e22);
                btnBg.setStrokeStyle(2, isCurrent ? 0xa7e86b : 0x456952);
                btnLabel.setColor(isCurrent ? '#a7e86b' : '#ffffff');
            });

            btnBg.on('pointerdown', () => {
                this.restartWithDifficulty(modeKey);
            });
        });

        // Keyboard Shortcut Hint
        this.scene.add.text(cx, cy + 88, 'Press SPACE to Replay  •  1: Easy  2: Medium  3: Hard', {
            fontFamily: 'Arial, sans-serif',
            fontSize: '13px',
            color: '#9bb0a3'
        }).setOrigin(0.5).setDepth(11);
    }
}
