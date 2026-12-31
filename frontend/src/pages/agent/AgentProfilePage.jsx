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
    <div className="page-stack">
      <div>
        <h1 className="page-title">Agent Profile &amp; Availability</h1>
        <p className="page-subtitle">Manage your contact details and live queue availability</p>
      </div>

      <div className="card-roomy">
        <div className="agent-profile-name-row">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="section-title-large">{currentUser.name}</div>
            <div className="text-small-muted">{currentUser.email}</div>
            <div className="agent-profile-row">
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

        <form onSubmit={handleSave} className="agent-profile-save-profile-form">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Work Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </form>
      </div>
    </div>
  )
}
