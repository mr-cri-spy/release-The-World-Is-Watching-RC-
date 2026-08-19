import { initialNPCs } from '../../data/npcProfiles'
import { NPC } from './NPC'

export function NPCManager() {
  return (
    <group name="npc-manager">
      {initialNPCs.map(profile => (
        <NPC key={profile.id} profile={profile} />
      ))}
    </group>
  )
}
