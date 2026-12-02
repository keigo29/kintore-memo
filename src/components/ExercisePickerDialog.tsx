import { useLiveQuery } from 'dexie-react-hooks'
import { Plus, Search } from 'lucide-react'
import { useState } from 'react'
import { db } from '../data/db'
import { normalize } from '../data/exercises'
import { MUSCLE_GROUPS, groupColor } from '../data/muscleGroups'
import type { MuscleGroup } from '../data/muscleGroups'
import { Dialog } from './Dialog'
import { ExerciseFormDialog } from './ExerciseFormDialog'

/*
  トレーニング中に種目を選ぶ
  ・筋群で絞り込み＋検索（種目の画面と同じ探し方）
  ・すでに入れた種目には「追加済み」の札（同じ種目を2回入れてもよい）
  ・ない種目は、ここで新しく作れる（探していた言葉と筋群を入れておく）。作ったらそのまま選ぶ
*/
type Props = {
  addedIds: string[]
  onPick: (exerciseId: string) => void
  onClose: () => void
}

export function ExercisePickerDialog({ addedIds, onPick, onClose }: Props) {
  const [group, setGroup] = useState<MuscleGroup | null>(null)
  const [query, setQuery] = useState('')
  const [creating, setCreating] = useState(false)
  const all = useLiveQuery(() => db.exercises.toArray(), [])

  if (creating) {
    return (
      <ExerciseFormDialog
        defaultName={query.trim()}
        defaultGroup={group ?? undefined}
        onCreated={(e) => onPick(e.id)}
        onClose={() => setCreating(false)}
        onDone={() => setCreating(false)}
      />
    )
  }

  const key = normalize(query)
  const list = (all ?? [])
    .filter((e) => !e.archived && (!group || e.muscleGroup === group) && (!key || normalize(e.name).includes(key)))
    .sort((a, b) => a.createdAt - b.createdAt)

  return (
    <Dialog
      title="種目を選ぶ"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={() => setCreating(true)}>
            <Plus strokeWidth={2} aria-hidden />
            新しい種目を作る
          </button>
          <span className="spacer" />
          <button type="button" className="btn" onClick={onClose}>
            閉じる
          </button>
        </>
      }
    >
      <label className="search">
        <Search strokeWidth={2} aria-hidden />
        <input
          className="input"
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="種目を探す"
          aria-label="種目を探す"
        />
      </label>

      <div className="choice-grid" role="group" aria-label="筋群で絞り込む">
        {MUSCLE_GROUPS.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            role="radio"
            aria-checked={group === id}
            className="choice"
            style={groupColor(id)}
            onClick={() => setGroup(group === id ? null : id)}
          >
            <span className="dot" aria-hidden />
            {name}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <div className="picker-empty">
          <p className="field-help">見つかりませんでした</p>
          <button type="button" className="btn btn-primary" onClick={() => setCreating(true)}>
            <Plus strokeWidth={2} aria-hidden />
            {query.trim() ? `「${query.trim()}」を新しく作る` : '新しい種目を作る'}
          </button>
        </div>
      ) : (
        <ul className="list picker-list">
          {list.map((e) => (
            <li key={e.id} style={groupColor(e.muscleGroup)}>
              <button type="button" className="list-row list-row-btn" onClick={() => onPick(e.id)}>
                <span className="dot" aria-hidden />
                <span className="list-name">{e.name}</span>
                {addedIds.includes(e.id) && <span className="tag tag-ok">追加済み</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  )
}
