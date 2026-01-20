import Experience from '../../Experience.js'
import { TOWER_TYPES } from '../../Utils/CONSTANTS.js'
import Archer from '../Defenses/Archer.js'
import Cannon from '../Defenses/Cannon.js'
import Freeze from '../Defenses/Freeze.js'
import Wizard from '../Defenses/Wizard.js'

export default class DefenderSpawner {
    static defenders = []

    constructor() {
        this.experience = new Experience()
        this.eventEmitter = this.experience.eventEmitter

        this.eventEmitter.on('towerSelected', (foundation, towerType) => {
            this.spawnDefender(foundation, towerType)
        })
    }

    spawnDefender(foundation, towerType) {
        console.log('Spawning Defender at:', foundation.position, towerType)
        if (!foundation || !foundation.tower) return

        let defender
        switch (towerType) {
            case TOWER_TYPES.WIZARD:
                defender = this.spawnWizard(foundation.tower)
                break
            case TOWER_TYPES.CANNON:
                defender = this.spawnCannon(foundation.tower)
                break
            case TOWER_TYPES.ARCHER:
                defender = this.spawnArcher(foundation.tower)
                break
            case TOWER_TYPES.FREEZE:
                defender = this.spawnFreeze(foundation.tower)
                break
            default:
                console.warn(`[DefenderSpawner] Unknown tower type: ${towerType}`)
                return
        }

        if (defender) {
            DefenderSpawner.defenders.push(defender)
        }
    }

    spawnWizard(tower) {
        console.log('Spawning Wizard at:', tower.position)
        const wizard = new Wizard({
            position: {
                x: tower.position.x,
                y: 1.5,
                z: tower.position.z
            }
        })
        tower.setDefender(wizard)
        return wizard
    }
    
    spawnCannon(tower) {
        const cannon = new Cannon({
            position: {
                x: tower.position.x,
                y: 1.5,
                z: tower.position.z
            }
        })
        tower.setDefender(cannon)
        return cannon
    }
    
    spawnArcher(tower) {
        const archer = new Archer({
            position: {
                x: tower.position.x,
                y: 1.5,
                z: tower.position.z
            }
        })
        tower.setDefender(archer)
        return archer
    }
    
    spawnFreeze(tower) {
        const freeze = new Freeze({
            position: {
                x: tower.position.x,
                y: 1.5,
                z: tower.position.z
            }
        })
        tower.setDefender(freeze)
        return freeze
    }

    update() {
        DefenderSpawner.defenders.forEach(defender => {
            if (defender.update) defender.update()
        })
    }

    reset() {
        DefenderSpawner.defenders.forEach(defender => {
            if (defender.dispose) defender.dispose()
        })
        DefenderSpawner.defenders = []
    }
}
