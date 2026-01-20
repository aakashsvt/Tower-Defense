import Experience from '../../Experience.js'
import { ENEMY_TYPES } from '../../Utils/CONSTANTS.js'

export default class WaveManager {
    constructor(enemySpawner) {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.time = this.experience.time
        this.enemySpawner = enemySpawner

        this.waves = [
            { count: 10 },
            { count: 15 },
            { count: 20 },
        ]

        this.currentWaveIndex = -1
        this.enemiesToSpawn = 0
        this.enemiesRemainingInWave = 0
        this.isWaveActive = false

        this.spawnInterval = 2000
        this.spawnTimer = 0

        this.startDelay = 3000
        this.startDelayTimer = 0
        this.hasStarted = false

        this.enemyTypes = Object.values(ENEMY_TYPES)

        this.registerEvents()
    }

    registerEvents() {
        this.eventEmitter.on('enemyDied', this.onEnemyResolved.bind(this))
        this.eventEmitter.on('enemyReachedCastle', this.onEnemyResolved.bind(this))
    }

    onEnemyResolved() {
        if (!this.isWaveActive) return
        this.enemiesRemainingInWave--
        this.checkWaveEnd()
    }

    checkWaveEnd() {
        if (
            this.isWaveActive &&
            this.enemiesToSpawn === 0 &&
            this.enemiesRemainingInWave === 0
        ) {
            this.startNextWave()
        }
    }

    startNextWave() {
        this.currentWaveIndex++

        if (this.currentWaveIndex >= this.waves.length) {
            this.isWaveActive = false
            return
        }

        const wave = this.waves[this.currentWaveIndex]

        this.enemiesToSpawn = wave.count
        this.enemiesRemainingInWave = wave.count
        this.spawnTimer = 0
        this.isWaveActive = true
        console.log(`Wave ${this.currentWaveIndex + 1} started`)
    }

    spawnRandomEnemy() {
        const randomType = this.enemyTypes[Math.floor(Math.random() * this.enemyTypes.length)]

        this.enemySpawner.spawnEnemy(randomType)
        this.enemiesToSpawn--
    }

    update() {
        const deltaMs = this.time.delta

        if (!this.hasStarted) {
            this.startDelayTimer += deltaMs
            if (this.startDelayTimer >= this.startDelay) {
                this.hasStarted = true
                this.startNextWave()
            }
            return
        }

        if (!this.isWaveActive) return
        if (this.enemiesToSpawn <= 0) return

        this.spawnTimer += deltaMs
        if (this.spawnTimer >= this.spawnInterval) {
            this.spawnRandomEnemy()
            this.spawnTimer = 0
        }
    }

    reset() {
        this.currentWaveIndex = -1
        this.enemiesToSpawn = 0
        this.enemiesRemainingInWave = 0
        this.isWaveActive = false
        this.hasStarted = false
        this.startDelayTimer = 0
        this.spawnTimer = 0
    }
}
