import StraightPath from './Blocks/StraightPath.js'
import Experience from '../Experience.js'
import Tower from './Blocks/Tower.js'
import Trees from './Blocks/Trees.js'
import Stones from './Blocks/Stones.js'
import Castle from './Blocks/Castle.js'
import Foundation from './Blocks/Foundation.js'
import WaterBlock from './Blocks/WaterBlock.js'
import Ground from './Blocks/Ground.js'
import House from './Blocks/House.js'
import { BlockType } from '../Utils/CONSTANTS.js'

export default class MapGenerator {
    constructor(levelData) {
        this.experience = new Experience()
        this.scene = this.experience.scene
        this.levelData = levelData
        this.towers = []
        this.foundations = []
        this.objects = []
        this.instancedMeshes = []
        this.generateMap()
    }

    generateMap() {
        this.paths = this.levelData.grid
        const offsetX = this.levelData.width / 2
        const offsetZ = this.levelData.height / 2
        const trees = []

        // --- Build map objects ---
        this.paths.forEach(path => {
            const worldX = path.position.x - offsetX + 0.5
            const worldZ = path.position.z - offsetZ + 0.5

            switch (path.type) {
                case BlockType.PATH:
                    this.objects.push(new StraightPath({ position: { x: worldX, z: worldZ } }))
                    break

                case BlockType.TOWER:
                    const foundation = new Foundation({ position: { x: worldX, z: worldZ } })
                    this.foundations.push(foundation)
                    break

                case BlockType.TREE:
                    trees.push(new Trees({ position: { x: worldX, z: worldZ } }))
                    break

                case BlockType.STONE:
                    this.objects.push(new Stones({ position: { x: worldX, z: worldZ } }))
                    break

                case BlockType.CASTLE:
                    this.objects.push(new Castle({ position: { x: worldX, z: worldZ } }))
                    break
                    
                case BlockType.HOUSE:
                    this.objects.push(new House({ position: { x: worldX, z: worldZ } }))
                    break
            }
        })

        this.objects.push(new Ground({ position: { x: 0, z: 0 } }))

        // --- Instancing (performance) ---
        this.instancedMeshes.push(StraightPath.combineIntoInstancedMesh(this.experience.scene))
        this.instancedMeshes.push(Tower.combineIntoInstancedMesh(this.experience.scene))
        
        const treeMeshes = Trees.combineIntoInstancedMeshes(trees, this.experience.scene)
        if (treeMeshes && treeMeshes.length > 0) {
             treeMeshes.forEach(mesh => this.instancedMeshes.push(mesh))
        }
    }

    destroy() {
        // Destroy individual objects
        this.objects.forEach(obj => {
            if (obj.destroy) obj.destroy()
            else if (obj.model) {
                this.scene.remove(obj.model)
                // traverse and dispose
                obj.model.traverse((child) => {
                    if (child.isMesh) {
                        child.geometry.dispose()
                        if(child.material.map) child.material.map.dispose()
                        child.material.dispose()
                    }
                })
            } else if (obj.mesh) {
                this.scene.remove(obj.mesh)
                obj.geometry.dispose()
                obj.material.dispose()
            }
        })
        this.objects = []

        // Destroy foundations
        this.foundations.forEach(foundation => {
             if (foundation.destroy) foundation.destroy()
        })
        this.foundations = []

        // Destroy instanced meshes
        this.instancedMeshes.forEach(mesh => {
            if (mesh) {
                this.scene.remove(mesh)
                mesh.geometry.dispose()
                mesh.material.dispose()
            }
        })
        this.instancedMeshes = []
        
        // Remove trees instanced meshes?
        // Trees.js needs to return them or I need to find them.
        // I will modify Trees.js to return the array of instanced meshes.
    }
}
