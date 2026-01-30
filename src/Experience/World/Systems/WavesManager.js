import Experience from '../../Experience.js'
import { ENEMY_TYPES } from '../../Utils/CONSTANTS.js'

export default class WavesManager {
    constructor(enemySpawner) {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter
        this.time = this.experience.time
        this.enemySpawner = enemySpawner

        this.waves = [
            { count: 7 },
            { count: 18 },
            { count: 25 },
        ]

        this.currentWaveIndex = -1
        this.enemiesToSpawn = 0
        this.enemiesRemainingInWave = 0
        this.isWaveActive = false

        this.spawnInterval = 2000
        this.spawnTimer = 0

        this.waitingForManualStart = true
        this.startDelay = 3000
        this.startDelayTimer = 0
        this.hasStarted = false

        this.enemyTypes = Object.values(ENEMY_TYPES)

        this.registerEvents()
    }

    registerEvents() {
        this.eventEmitter.on('enemyDied', this.onEnemyResolved.bind(this))
        this.eventEmitter.on('enemyReachedCastle', this.onEnemyResolved.bind(this))
        this.eventEmitter.on('startWave', () => {
            if (this.waitingForManualStart) {
                this.waitingForManualStart = false
                this.hasStarted = true
                this.startNextWave()
            }
        })
    }
    
    unregisterEvents() {
        this.eventEmitter.off('enemyDied')
        this.eventEmitter.off('enemyReachedCastle')
        this.eventEmitter.off('startWave')
    }

    onEnemyResolved() {
        if (!this.isWaveActive) return
        this.enemiesRemainingInWave--
        this.checkWaveEnd()
        console.log(`Enemies remaining in wave: ${this.enemiesRemainingInWave}`)
    }

    checkWaveEnd() {
        if (
            this.isWaveActive &&
            this.enemiesToSpawn === 0 &&
            this.enemiesRemainingInWave === 0
        ) {
            console.log('wave ended');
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
        this.eventEmitter.trigger('waveStarted', [{
            current: this.currentWaveIndex + 1,
            total: this.waves.length
        }])
    }

    spawnRandomEnemy() {
        const randomType = this.enemyTypes[Math.floor(Math.random() * this.enemyTypes.length)]

        this.enemySpawner.spawnEnemy(randomType)
        this.enemiesToSpawn--
    }

    update() {
        const deltaMs = this.time.delta

        // DO NOTHING until first manual start
        if (!this.hasStarted) return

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
        this.waitingForManualStart = true
        this.startDelayTimer = 0
        this.spawnTimer = 0
    }
}
