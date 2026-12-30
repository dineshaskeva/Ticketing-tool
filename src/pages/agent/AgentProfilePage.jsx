import { useState } from 'react'
import { Avatar, Badge, Button, Input, Select } from '@/components/ui'
import { getRoleLabel } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export default function AgentProfilePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser)
  const updateUser = useUserStore((s) => s.updateUser)
  const setAvailability = useUserStore((s) => s.setAvailability)
  const addToast = useToastStore((s) => s.addToast)

  const [name, setName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')

  if (!currentUser) return null

  const handleSave = (e) => {
    e.preventDefault()
    updateUser(currentUser.id, { name: name.trim(), phone: phone.trim() })
    updateCurrentUser({ name: name.trim(), phone: phone.trim() })
    addToast({ title: 'Profile saved', message: 'Your profile details were updated.', type: 'success' })
  }

  return (
    <div className="space-y-6 w-full">
      <div>
        <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Agent Profile &amp; Availability</h1>
        <p className="text-sm text-slate-500 mt-0.5">Manage your contact details and live queue availability</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5">
        <div className="flex items-center gap-4 pb-4 border-b border-slate-100">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="text-lg font-bold text-slate-900">{currentUser.name}</div>
            <div className="text-xs text-slate-500">{currentUser.email}</div>
            <div className="mt-1.5 flex flex-wrap items-center gap-2">
              <Badge tone="emerald">{getRoleLabel(currentUser)}</Badge>
              {(currentUser.skills || []).map((sk) => (
                <Badge key={sk} tone="slate">{sk}</Badge>
              ))}
            </div>
          </div>
        </div>

        <Select
          label="Queue Availability Status"
          value={currentUser.availability || 'online'}
          onChange={(e) => {
            const val = e.target.value
            setAvailability(currentUser.id, val)
            updateCurrentUser({ availability: val })
          }}
          options={[
            { value: 'online', label: 'Online (Available for Auto-Assign)' },
            { value: 'away', label: 'Away' },
            { value: 'busy', label: 'Busy' },
            { value: 'offline', label: 'Offline' },
          ]}
        />

        <form onSubmit={handleSave} className="space-y-4 pt-2 border-t border-slate-100">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Work Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </form>
      </div>
    </div>
  )
}
