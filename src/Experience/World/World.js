import Experience from '../Experience.js'
import TransformControlsManager from '../Utils/TransformControlsManager.js'
import Environment from './Environment.js'
import MapGenerator from './MapGenerator.js'
import LevelManager from './LevelManager.js'
import RaycastManager from './Systems/RaycastManager.js'
import UIManager from '../UI/UIManager.js'
import Tower from './Blocks/Tower.js'
import TowerBuilder from './Systems/TowerBuilder.js'
import DefenderSpawner from './Systems/DefenderSpawner.js'
import EnemySpawner from './Systems/EnemySpawner.js'
import WavesManager from './Systems/WavesManager.js'
import TextHandler from '../Utils/TextHandler.js'

export default class World {
    constructor() {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.resources = this.experience.resources

        this.levelManager = new LevelManager()
        this.uiManager = new UIManager()

        this.resources.on('ready', async () => {
            await this.init()
        })
    }

    async init() {
        // Load level data
        this.experience.init()
        await this.levelManager.load()

        if (!this.environment) this.environment = new Environment()

        this.mapGenerator = new MapGenerator(this.levelManager.getLevelData().levelData)

        if (this.raycastManager) {
            for (const foundation of this.mapGenerator.foundations) {
                this.raycastManager.register(foundation.model)
            }
        } else {
            this.raycastManager = new RaycastManager()
            for (const foundation of this.mapGenerator.foundations) {
                this.raycastManager.register(foundation.model)
            }
        }

        if (!this.textHandler) this.textHandler = new TextHandler()
        if (!this.towerBuilder) this.towerBuilder = new TowerBuilder()
        if (!this.defenderSpawner) this.defenderSpawner = new DefenderSpawner()

        if (this.enemySpawner) {
            this.enemySpawner.movePath = this.levelManager.getLevelData().movePath
            this.enemySpawner.levelData = this.levelManager.getLevelData().levelData
        } else {
            this.enemySpawner = new EnemySpawner(this.levelManager.getLevelData().movePath, this.levelManager.getLevelData().levelData)
        }

        if (!this.wavesManager) this.wavesManager = new WavesManager(this.enemySpawner)
    }

    async restart() {
        if (this.mapGenerator) this.mapGenerator.destroy()
        if (this.enemySpawner) this.enemySpawner.reset()
        if (this.defenderSpawner) this.defenderSpawner.reset()
        if (this.towerBuilder) this.towerBuilder.reset()
        if (this.wavesManager) this.wavesManager.reset()
        if (this.raycastManager) this.raycastManager.reset()
        if (this.uiManager) this.uiManager.reset()
        if (this.experience.currencyManager) this.experience.currencyManager.reset()
        Tower.reset()

        this.levelManager.reset()
        await this.init()
    }

    addTransformControls() {
        this.transformControlsManager = new TransformControlsManager(
            this.experience.camera.instance,
            this.experience.renderer.instance.domElement,
            this.experience.scene,
            this.experience.scene.children
        )
        this.transformControlsManager.setOrbitControls(this.experience.camera.controls);
    }

    update() {
        this.defenderSpawner && this.defenderSpawner.update()
        this.enemySpawner && this.enemySpawner.update()
        this.wavesManager && this.wavesManager.update()
    }
}
