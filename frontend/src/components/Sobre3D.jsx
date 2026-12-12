import React, { useEffect } from 'react'
import { useGLTF, useAnimations } from '@react-three/drei'
import * as THREE from 'three'

export function Sobre3D({ abierto, ...props }) {
  const group = React.useRef()
  const { nodes, materials, animations } = useGLTF('/sobre2.glb')
  const { actions } = useAnimations(animations, group)

  // Disparar la animación incorporada
  useEffect(() => {
    if (abierto && actions) {
      const nombreAnimacion = Object.keys(actions)[0]; 
      if (nombreAnimacion) {
        const anim = actions[nombreAnimacion];
        anim.reset();
        anim.setLoop(THREE.LoopOnce, 1);
        anim.clampWhenFinished = true;
        anim.play();
      }
    }
  }, [abierto, actions])

  // Truco de material mate oscuro (sin metalizados para un look elegante)
  useEffect(() => {
    if (materials.wire_086086086) {
      materials.wire_086086086.color.set('#4d4c4c'); // Un tono oscuro de oro
      materials.wire_086086086.roughness = 0.9;
      materials.wire_086086086.metalness = 0.0; // Eliminamos brillo metálico
    }
    
  }, [materials])

  return (
    <group ref={group} {...props} dispose={null}>
      <group name="Sketchfab_Scene">
        <group name="Sketchfab_model" rotation={[-Math.PI / 2, 0, 0]}>
          <group name="root">
            <group name="GLTF_SceneRootNode" rotation={[Math.PI / 2, 0, 0]}>
              <group name="Sketchfab_model_0" rotation={[-Math.PI / 2, 0, 0]}>
                <group name="root_1">
                  <group name="GLTF_SceneRootNode_2" rotation={[Math.PI / 2, 0, 0]}>
                    
                    {/* CUERPO DEL SOBRE Y SELLOS */}
                    <group name="EnvelopeFREE_wire_086086086_0_6_3" position={[-7.912, 2.659, -0.289]} rotation={[-Math.PI / 2, 0, 2.886]} scale={0.189}>
                      <group name="Object_4_4">
                        <mesh name="Object_8" geometry={nodes.Object_8.geometry} material={materials.wire_086086086} castShadow receiveShadow />
                      </group>
                      <group name="Object_5_5">
                        <mesh name="Object_10" geometry={nodes.Object_10.geometry} material={materials.lowell_stamp} castShadow />
                      </group>
                    </group>

                    {/* LA PESTAÑA SUPERIOR (Solapa) */}
                    <group name="EnvelopeFREE_wire_086086086_0001_8_8" position={[0.053, 4.964, 1.789]} rotation={[1.661, 0.023, -2.882]} scale={0.189}>
                      <group name="Object_9_9">
                        <mesh name="Object_16" geometry={nodes.Object_16.geometry} material={materials.wire_086086086} castShadow receiveShadow />
                      </group>
                    </group>

                    {/* --- CARTA PREDISEÑADA --- */}
                    
                    {/* <group name="LetterFREE__0_7_6" position={[0.07, 3.77, 1.797]} rotation={[-Math.PI, 0.256, -Math.PI]} scale={0.189}>
                      <group name="Object_7_7">
                        <mesh name="Object_13" geometry={nodes.Object_13.geometry} material={materials.LetterFREE__0} />
                      </group>
                    </group>
                    */}

                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

useGLTF.preload('/sobre2.glb')