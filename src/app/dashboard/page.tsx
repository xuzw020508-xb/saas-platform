import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Users, ShoppingCart, Wallet, Activity, ArrowUpRight, Building2, ClipboardList } from "lucide-react";

const money = (value: number, currency = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value || 0);

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const membershipResult = await supabase.from("organization_members")
    .select("organization_id, role").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
  let membership = membershipResult.data;

  // New authenticated users get a private owner workspace after email verification/sign-in.
  if (!membership) {
    const { data: workspaceId, error: workspaceError } = await supabase.rpc("ensure_user_workspace");
    if (!workspaceError && workspaceId) {
      const { data: createdMembership } = await supabase.from("organization_members")
        .select("organization_id, role").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
      membership = createdMembership;
    }
  }

  if (!membership) {
    return <main className="dashboard"><header className="topbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><form action="/auth/signout" method="post"><button className="btn secondary">退出登录</button></form></header><section className="empty-state"><Building2 size={34}/><h1>欢迎加入 Northstar</h1><p>当前账户还没有加入企业工作空间。请联系组织管理员邀请你，或稍后完成企业初始化。</p><p className="muted">登录账户：{user.email}</p></section></main>;
  }

  const orgId = membership.organization_id;
  const [{ data: organization }, customers, orders, payments, recentOrders] = await Promise.all([
    supabase.from("organizations").select("name, base_currency").eq("id", orgId).maybeSingle(),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("organization_id", orgId),
    supabase.from("orders").select("id, gross_amount, discount_amount, order_currency, order_status", { count: "exact" }).eq("organization_id", orgId),
    supabase.from("payment_transactions").select("amount,currency,transaction_type").eq("organization_id", orgId).eq("transaction_status", "settled").eq("transaction_type", "payment"),
    supabase.from("orders").select("id, order_number, order_status, gross_amount, order_currency, ordered_at, customers(display_name)").eq("organization_id", orgId).order("ordered_at", { ascending: false }).limit(6)
  ]);

  const orderRows = orders.data || [];
  const revenue = (payments.data || []).filter(item => item.currency?.trim() === (organization?.base_currency?.trim() || "USD")).reduce((sum, item) => sum + (item.transaction_type === "payment" ? 1 : -1) * Number(item.amount || 0), 0);
  const pending = orderRows.filter((item) => item.order_status === "pending").length;
  const currency = organization?.base_currency?.trim() || "USD";

  return <>
    <header className="appbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><div className="appbar-right"><span className="org-pill"><Building2 size={14}/>{organization?.name || "企业工作空间"}</span><span className="role-pill">{membership.role}</span><form action="/auth/signout" method="post"><button className="btn secondary">退出登录</button></form></div></header>
    <div className="app-layout">
      <aside className="sidebar"><div className="side-label">经营管理</div><Link className="side-link active" href="/dashboard"><Activity size={17}/>业务总览</Link><Link className="side-link" href="/dashboard/customers"><Users size={17}/>客户管理</Link><Link className="side-link" href="/dashboard/orders"><ShoppingCart size={17}/>订单管理</Link><Link className="side-link" href="/dashboard/finance"><Wallet size={17}/>财务概览</Link><Link className="side-link" href="/dashboard/team"><Users size={17}/>团队与权限</Link><Link className="side-link" href="/dashboard/settings"><Building2 size={17}/>企业设置</Link><div className="side-bottom"><div className="user-avatar">{(user.user_metadata?.full_name || user.email || "N").slice(0,1).toUpperCase()}</div><div><strong>{user.user_metadata?.full_name || "账户用户"}</strong><small>{user.email}</small></div></div></aside>
      <main className="app-main"><div className="page-heading"><div><div className="eyebrow">BUSINESS OVERVIEW</div><h1>业务总览</h1><p>欢迎回来，{user.user_metadata?.full_name || "个人经营者"}。这是你的个人公司经营概况。</p></div><span className="date-chip">{new Date().toLocaleDateString("zh-CN", { year:"numeric", month:"long", day:"numeric" })}</span></div>
        <section className="metric-grid"><article className="metric-card"><div className="metric-top"><span>客户总数</span><span className="metric-icon"><Users size={18}/></span></div><strong>{customers.count ?? 0}</strong><small>当前组织客户档案</small></article><article className="metric-card"><div className="metric-top"><span>订单总数</span><span className="metric-icon"><ShoppingCart size={18}/></span></div><strong>{orders.count ?? 0}</strong><small>{pending} 笔待处理订单</small></article><article className="metric-card"><div className="metric-top"><span>已结算收款</span><span className="metric-icon"><Wallet size={18}/></span></div><strong>{money(revenue, currency)}</strong><small>已结算的收款交易合计</small></article><article className="metric-card"><div className="metric-top"><span>账户身份</span><span className="metric-icon"><Building2 size={18}/></span></div><strong className="role-value">{membership.role === "owner" ? "个人经营者" : membership.role}</strong><small>当前账户身份</small></article></section>
        <section className="content-panel"><div className="panel-heading"><div><h2>最近订单</h2><p>最近创建的经营订单</p></div><Link className="text-link" href="/dashboard/orders">查看全部 <ArrowUpRight size={15}/></Link></div>
          {recentOrders.data?.length ? <div className="table-wrap"><table><thead><tr><th>订单编号</th><th>客户</th><th>日期</th><th>金额</th><th>状态</th></tr></thead><tbody>{recentOrders.data.map((order) => <tr key={order.id}><td className="order-code">{order.order_number}</td><td>{(order.customers as {display_name?:string} | null)?.display_name || "—"}</td><td>{new Date(order.ordered_at).toLocaleDateString("zh-CN")}</td><td>{money(Number(order.gross_amount), order.order_currency || currency)}</td><td><span className={"status status-" + order.order_status}>{order.order_status}</span></td></tr>)}</tbody></table></div> : <div className="empty-table"><ClipboardList size={25}/><strong>还没有订单记录</strong><span>创建第一笔订单后，业务动态会显示在这里。</span><Link className="btn" href="/dashboard/orders">进入订单管理</Link></div>}
        </section>
      </main>
    </div>
  </>;
}