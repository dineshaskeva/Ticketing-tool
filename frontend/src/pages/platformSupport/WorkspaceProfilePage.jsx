import { useState } from 'react'
import { Avatar, Badge, Button, Input } from '@/components/ui'
import { getRoleLabel } from '@/utils/domain/permissions'
import { useAuthStore } from '@/store/authStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export default function WorkspaceProfilePage() {
  const currentUser = useAuthStore((s) => s.currentUser)
  const updateCurrentUser = useAuthStore((s) => s.updateCurrentUser)
  const updateUser = useUserStore((s) => s.updateUser)
  const addToast = useToastStore((s) => s.addToast)

  const [name, setName] = useState(currentUser?.name || '')
  const [phone, setPhone] = useState(currentUser?.phone || '')

  if (!currentUser) return null

  const handleSave = (e) => {
    e.preventDefault()
    updateUser(currentUser.id, { name: name.trim(), phone: phone.trim() })
    updateCurrentUser({ name: name.trim(), phone: phone.trim() })
    addToast({ title: 'Profile updated', message: 'Your profile changes have been saved.', type: 'success' })
  }

  return (
    <div className="workspace-profile-my-profile-stack">
      <div>
        <h1 className="page-title">My Profile</h1>
        <p className="page-subtitle">Manage your ASKEVA account details</p>
      </div>

      <div className="card-roomy">
        <div className="workspace-profile-name-row">
          <Avatar name={currentUser.name} size="lg" />
          <div>
            <div className="section-title-large">{currentUser.name}</div>
            <div className="text-small-muted">{currentUser.email}</div>
            <div className="workspace-profile-team-row">
              <Badge tone="emerald">{getRoleLabel(currentUser)}</Badge>
              {currentUser.team && <Badge tone="slate">{currentUser.team}</Badge>}
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="stack-md">
          <Input label="Full Name" value={name} onChange={(e) => setName(e.target.value)} required />
          <Input label="Phone" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <Input label="Email (Read-Only)" value={currentUser.email} disabled />
          <Button type="submit">Save Profile</Button>
        </form>
      </div>
    </div>
  )
}
