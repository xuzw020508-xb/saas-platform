import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createCustomer } from "./actions";
import { Users } from "lucide-react";

export default async function CustomersPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");
  const { data: membership } = await supabase.from("organization_members").select("organization_id").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
  if (!membership) redirect("/dashboard");
  const { data: customers } = await supabase.from("customers").select("id, customer_code, display_name, email, phone, country_region, customer_status, created_at").eq("organization_id", membership.organization_id).order("created_at", { ascending: false }).limit(100);
  return <><header className="appbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><Link className="btn secondary" href="/dashboard">返回总览</Link></header><main className="app-main standalone"><div className="page-heading"><div><div className="eyebrow">CUSTOMER RELATIONSHIP</div><h1>客户管理</h1><p>集中维护客户档案、联系方式与客户状态。</p></div><span className="date-chip">{customers?.length || 0} 位客户</span></div>
  <section className="content-panel"><div className="panel-heading"><div><h2>新增客户</h2><p>新客户会归属到当前组织。</p></div></div><form action={createCustomer} className="customer-form"><label>客户名称<input name="display_name" required placeholder="公司或联系人名称"/></label><label>邮箱<input name="email" type="email" placeholder="name@example.com"/></label><label>电话<input name="phone" placeholder="+1 555 000 0000"/></label><label>国家 / 地区<input name="country_region" placeholder="United States"/></label><label>客户来源<input name="first_source" placeholder="Website / Referral"/></label><button className="btn">保存客户</button></form></section>
  <section className="content-panel"><div className="panel-heading"><div><h2>客户列表</h2><p>显示最近创建的 100 条客户档案。</p></div></div>{customers?.length ? <div className="table-wrap"><table><thead><tr><th>客户编号</th><th>客户名称</th><th>联系方式</th><th>地区</th><th>状态</th></tr></thead><tbody>{customers.map(c=><tr key={c.id}><td className="order-code">{c.customer_code || "—"}</td><td>{c.display_name}</td><td>{c.email || c.phone || "—"}</td><td>{c.country_region || "—"}</td><td><span className={"status status-" + c.customer_status}>{c.customer_status}</span></td></tr>)}</tbody></table></div> : <div className="empty-table"><Users size={24}/><strong>暂无客户</strong><span>通过上方表单添加第一位客户。</span></div>}</section></main></>;
}