import { ShieldCheck } from 'lucide-react'
import { Badge, Toggle } from '@/components/elements'
import { COMPANY_TOGGLEABLE_PERMISSIONS } from '@/utils/domain/permissions'
import { useDispatch, useSelector } from 'react-redux'
import { toggleCompanyPermission } from '@/redux/slices/permissionsSlice'
import { addToast } from '@/redux/slices/toastsSlice'

export default function AccessControlPage() {
  const dispatch = useDispatch()
  const companies = useSelector((s) => s.users.companies)
  const companyPermissions = useSelector((s) => s.permissions.companyPermissions)

  const handleToggle = (company, perm) => {
    const current = companyPermissions[company.id]?.[perm.key] !== false
    dispatch(toggleCompanyPermission(company.id, perm.key))
    dispatch(addToast({
      title: `${perm.label} ${current ? 'disabled' : 'enabled'}`,
      message: `Updated live for ${company.name}.`,
      type: 'info',
    }))
  }

  return (
    <div className="stack-xl">
      <div className="stack-column-gap-4 between page-header-center">
        <div>
          <h1 className="page-title-small">Tenant Access Control</h1>
          <p className="text-body mt-0-5-secondary">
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
                <th className="p-4x6 access-control-capability-permission-table-heading">Capability / Permission</th>
                {companies.map((c) => (
                  <th key={c.id} className="p-4x6 text-center access-control-name-table-heading">
                    <div className="text-semibold text-strong-2">{c.name}</div>
                    <div className="text-tiny-faint mt-0-5 normal">
                      {c.plan} Plan
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divided-list">
              {COMPANY_TOGGLEABLE_PERMISSIONS.map((perm) => (
                <tr key={perm.key} className="smooth access-control-label-table-row">
                  <td className="p-4x6">
                    <div className="text-body medium text-strong-2">{perm.label}</div>
                    <div className="text-small text-faint mt-0-5 code-text">{perm.key}</div>
                  </td>
                  {companies.map((comp) => {
                    const enabled = companyPermissions[comp.id]?.[perm.key] !== false
                    return (
                      <td key={comp.id} className="p-4x6 text-center">
                        <div className="inline-flex justify-center">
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
