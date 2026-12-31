import { ShieldCheck } from 'lucide-react'
import { Badge, Toggle } from '@/components/ui'
import { COMPANY_TOGGLEABLE_PERMISSIONS } from '@/utils/domain/permissions'
import { usePermissionStore } from '@/store/permissionStore'
import { useToastStore } from '@/store/toastStore'
import { useUserStore } from '@/store/userStore'

export default function AccessControlPage() {
  const companies = useUserStore((s) => s.companies)
  const companyPermissions = usePermissionStore((s) => s.companyPermissions)
  const toggleCompanyPermission = usePermissionStore((s) => s.toggleCompanyPermission)
  const addToast = useToastStore((s) => s.addToast)

  const handleToggle = (company, perm) => {
    const current = companyPermissions[company.id]?.[perm.key] !== false
    toggleCompanyPermission(company.id, perm.key)
    addToast({
      title: `${perm.label} ${current ? 'disabled' : 'enabled'}`,
      message: `Updated live for ${company.name}.`,
      type: 'info',
    })
  }

  return (
    <div className="stack-xl">
      <div className="page-header-center">
        <div>
          <h1 className="page-title-small">Tenant Access Control</h1>
          <p className="page-subtitle-dark">
            Toggle feature capabilities per company. Changes propagate to the Admin UI immediately.
          </p>
        </div>
        <Badge tone="indigo">
          <ShieldCheck className="icon-sm" /> Live Policy Matrix
        </Badge>
      </div>

      <div className="table-card-small">
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr className="text-small-semibold-white askeva-table-head">
                <th className="access-control-capability-permission-table-heading">Capability / Permission</th>
                {companies.map((c) => (
                  <th key={c.id} className="access-control-name-table-heading">
                    <div className="text-semibold-strong">{c.name}</div>
                    <div className="access-control-plan-text">
                      {c.plan} Plan
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divided-list">
              {COMPANY_TOGGLEABLE_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="access-control-label-table-row">
                  <td className="access-control-label-table-cell">
                    <div className="text-medium-medium-weight-strong">{perm.label}</div>
                    <div className="access-control-key-text">{perm.key}</div>
                  </td>
                  {companies.map((comp) => {
                    const enabled = companyPermissions[comp.id]?.[perm.key] !== false
                    return (
                      <td key={comp.id} className="access-control-table-cell">
                        <div className="access-control-row">
                          <Toggle
                            checked={enabled}
                            onChange={() => handleToggle(comp, perm)}
                          />
                        </div>
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
