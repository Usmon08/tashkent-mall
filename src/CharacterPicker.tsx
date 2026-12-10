import { useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { CharacterModel } from './CharacterModel'
import { characters, characterByName } from './characters'

export default function CharacterPicker({ onChoose }: { onChoose: (name: string) => Promise<void> }) {
  const [name, setName] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const preview = characterByName(name) ?? characters[0]
  return <main className="character-entry">
    <form onSubmit={async event => {
      event.preventDefault()
      if (!name || busy) return
      setBusy(true)
      setError('')
      try { await onChoose(name) } catch { setError('Avatar saqlanmadi. Ulanishni tekshirib, qayta urining.'); setBusy(false) }
    }}>
      <h1>Avataringizni tanlang</h1>
      <div className="character-preview" aria-hidden="true">
        <Canvas frameloop="demand" dpr={[1,1.5]} camera={{position:[.58,1.18,3.25], fov:38}} onCreated={({camera})=>camera.lookAt(0,1,0)}>
          <hemisphereLight args={['#fff8ef','#d4bba0',2]}/><directionalLight position={[3,4,5]} intensity={2}/>
          <CharacterModel name={preview.name}/>
        </Canvas>
      </div>
      <p aria-live="polite"><strong>{preview.name}</strong> · {preview.role}</p>
      <fieldset disabled={busy}><legend>Mall ichidagi ko‘rinishingiz</legend>
        {characters.map(person=><label key={person.name}><input required type="radio" name="character" value={person.name} checked={name===person.name} onChange={()=>setName(person.name)}/>{person.name}</label>)}
      </fieldset>
      {error && <p role="alert">{error}</p>}
      <button type="submit" disabled={!name || busy}>{busy?'Saqlanmoqda…':'Mallga kirish'}</button>
    </form>
  </main>
}
