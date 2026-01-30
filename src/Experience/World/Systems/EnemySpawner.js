import Experience from '../../Experience.js'
import { ENEMY_TYPES } from '../../Utils/CONSTANTS.js'
import GaurdamonEnemy from '../Enemies/GaurdamonEnemy.js'
import GoblimonEnemy from '../Enemies/GoblimonEnemy.js'
import RedPantherEnemy from '../Enemies/RedPantherEnemy.js'

export default class EnemySpawner {
    static enemies = []

    constructor(movePath, levelData) {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.movePath = movePath
        this.levelData = levelData
        this.registerEvents()
    }

    registerEvents() {
        this.eventEmitter.on('enemyDied', (enemy) => {
            const index = EnemySpawner.enemies.indexOf(enemy)
            if (index !== -1) {
                EnemySpawner.enemies.splice(index, 1)
                this.eventEmitter.trigger('addCoins', [20])
            }
        })

        this.eventEmitter.on('enemyReachedCastle', (damage, enemy) => {
            if (enemy) {
                const index = EnemySpawner.enemies.indexOf(enemy)
                if (index !== -1) {
                    EnemySpawner.enemies.splice(index, 1)
                }
            }
        })
    }

    unregisterEvents() {
        this.eventEmitter.off('enemyDied')
        this.eventEmitter.off('enemyReachedCastle')
    }

    spawnEnemy(enemyType) {
        if (!enemyType) return

        let enemy
        switch (enemyType) {
            case ENEMY_TYPES.GAURDAMON:
                enemy = this.spawnGaurdamon()
                break
            case ENEMY_TYPES.GOBLIMON:
                enemy = this.spawnGoblimon()
                break
            case ENEMY_TYPES.RED_PANTHER:
                enemy = this.spawnRedPanther()
                break
            default:
                console.warn(`[EnemySpawner] Unknown enemy type: ${enemyType}`)
                return
        }

        if (enemy) {
            EnemySpawner.enemies.push(enemy)
        }
    }

    spawnGaurdamon() {
        const gaurdamon = new GaurdamonEnemy({
            position: { x: 0, y: 0.5, z: 0 },
            scale: 0.5,
            movePath: this.movePath,
            speed: 1,
            levelData: this.levelData,
        })
        return gaurdamon
    }

    spawnGoblimon() {
        const goblimon = new GoblimonEnemy({
            position: { x: 0, y: 0.05, z: 0 },
            scale: 0.3,
            movePath: this.movePath,
            speed: 1.4,
            levelData: this.levelData,
        })
        return goblimon
    }

    spawnRedPanther() {
        const redPanther = new RedPantherEnemy({
            position: { x: 0, y: 0.1, z: 0 },
            scale: 0.48,
            movePath: this.movePath,
            speed: 0.8,
            levelData: this.levelData,
        })
        return redPanther
    }

    getEnemies() {
        return EnemySpawner.enemies
    }

    update() {
        EnemySpawner.enemies.forEach(enemy => {
            if (enemy.update) enemy.update()
        })
    }

    reset() {
        EnemySpawner.enemies.forEach(enemy => {
            if (enemy.dispose) enemy.dispose()
        })
        EnemySpawner.enemies = []
        // this.unregisterEvents()
    }
}
