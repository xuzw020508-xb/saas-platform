import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Users, ShoppingCart, Wallet, Activity, ArrowUpRight, Building2, ClipboardList, Settings } from "lucide-react";

const money = (value: number, currency = "USD") => new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 0 }).format(value || 0);

export default async function Dashboard() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const membershipResult = await supabase.from("organization_members")
    .select("organization_id, role").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
  let membership = membershipResult.data;

  // Provision a private owner workspace for a newly authenticated personal account.
  if (!membership) {
    const { data: workspaceId, error: workspaceError } = await supabase.rpc("ensure_user_workspace");
    if (!workspaceError && workspaceId) {
      const { data: createdMembership } = await supabase.from("organization_members")
        .select("organization_id, role").eq("user_id", user.id).eq("is_active", true).limit(1).maybeSingle();
      membership = createdMembership;
    }
  }

  if (!membership) {
    return <main className="dashboard"><header className="topbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><form action="/auth/signout" method="post"><button className="btn secondary">退出登录</button></form></header><section className="empty-state"><Building2 size={34}/><h1>个人工作空间尚未就绪</h1><p>系统暂时无法为当前账户加载个人工作空间。请重新登录；如果问题持续存在，请联系系统支持。</p><p className="muted">登录账户：{user.email}</p></section></main>;
  }

  const orgId = membership.organization_id;
  const [{ data: organization }, customers, orders, recentOrders] = await Promise.all([
    supabase.from("organizations").select("name, base_currency").eq("id", orgId).maybeSingle(),
    supabase.from("customers").select("id", { count: "exact", head: true }).eq("organization_id", orgId),
    supabase.from("orders").select("id", { count: "exact", head: true }).eq("organization_id", orgId),
    supabase.from("orders").select("id, order_number, order_status, gross_amount, order_currency, ordered_at, customers(display_name)").eq("organization_id", orgId).order("ordered_at", { ascending: false }).limit(6)
  ]);

  // Read the ledger in pages so dashboard totals do not silently stop at PostgREST's row limit.
  let paymentRows: Array<{ amount: number | string | null; currency: string | null; transaction_type: string }> = [];
  let paymentReadFailed = false;
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from("payment_transactions")
      .select("amount,currency,transaction_type")
      .eq("organization_id", orgId)
      .eq("transaction_status", "settled")
      .order("created_at", { ascending: true })
      .range(from, from + 999);
    if (error) {
      paymentReadFailed = true;
      break;
    }
    paymentRows = paymentRows.concat(data || []);
    if (!data || data.length < 1000) break;
  }

  const currency = organization?.base_currency?.trim() || "USD";
  const revenue = paymentRows
    .filter(item => item.currency?.trim() === currency)
    .reduce((sum, item) => sum + (item.transaction_type === "payment" ? 1 : -1) * Number(item.amount || 0), 0);

  return <>
    <header className="appbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><div className="appbar-right"><span className="org-pill"><Building2 size={14}/>{organization?.name || "个人工作空间"}</span><span className="role-pill">{membership.role === "owner" ? "个人经营者" : membership.role}</span><form action="/auth/signout" method="post"><button className="btn secondary">退出登录</button></form></div></header>
    <div className="app-layout">
      <aside className="sidebar"><div className="side-label">个人经营</div><Link className="side-link active" href="/dashboard"><Activity size={17}/>经营总览</Link><Link className="side-link" href="/dashboard/customers"><Users size={17}/>客户管理</Link><Link className="side-link" href="/dashboard/orders"><ShoppingCart size={17}/>订单管理</Link><Link className="side-link" href="/dashboard/finance"><Wallet size={17}/>财务管理</Link><Link className="side-link" href="/dashboard/settings"><Settings size={17}/>经营设置</Link><div className="side-bottom"><div className="user-avatar">{(user.user_metadata?.full_name || user.email || "N").slice(0,1).toUpperCase()}</div><div><strong>{user.user_metadata?.full_name || "账户用户"}</strong><small>{user.email}</small></div></div></aside>
      <main className="app-main"><div className="page-heading"><div><div className="eyebrow">PERSONAL BUSINESS OVERVIEW</div><h1>经营总览</h1><p>欢迎回来，{user.user_metadata?.full_name || "个人经营者"}。这里汇总你的客户、订单和实际回款。</p></div><span className="date-chip">{new Date().toLocaleDateString("zh-CN", { year:"numeric", month:"long", day:"numeric" })}</span></div>
        <section className="metric-grid"><article className="metric-card"><div className="metric-top"><span>客户总数</span><span className="metric-icon"><Users size={18}/></span></div><strong>{customers.count ?? 0}</strong><small>个人工作空间内的客户档案</small></article><article className="metric-card"><div className="metric-top"><span>订单总数</span><span className="metric-icon"><ShoppingCart size={18}/></span></div><strong>{orders.count ?? 0}</strong><small>个人工作空间内的订单</small></article><article className="metric-card"><div className="metric-top"><span>净回款</span><span className="metric-icon"><Wallet size={18}/></span></div><strong>{paymentReadFailed ? "—" : money(revenue, currency)}</strong><small>{paymentReadFailed ? "交易读取失败，请刷新后重试" : "已结算收款减去退款与拒付 · " + currency}</small></article><article className="metric-card"><div className="metric-top"><span>账户身份</span><span className="metric-icon"><Building2 size={18}/></span></div><strong className="role-value">{membership.role === "owner" ? "个人经营者" : membership.role}</strong><small>当前账户身份</small></article></section>
        <section className="content-panel"><div className="panel-heading"><div><h2>最近订单</h2><p>最近创建的经营订单</p></div><Link className="text-link" href="/dashboard/orders">查看全部 <ArrowUpRight size={15}/></Link></div>
          {recentOrders.data?.length ? <div className="table-wrap"><table><thead><tr><th>订单编号</th><th>客户</th><th>日期</th><th>金额</th><th>状态</th></tr></thead><tbody>{recentOrders.data.map((order) => <tr key={order.id}><td className="order-code">{order.order_number}</td><td>{(order.customers as {display_name?:string} | null)?.display_name || "—"}</td><td>{new Date(order.ordered_at).toLocaleDateString("zh-CN")}</td><td>{money(Number(order.gross_amount), order.order_currency || currency)}</td><td><span className={"status status-" + order.order_status}>{order.order_status}</span></td></tr>)}</tbody></table></div> : <div className="empty-table"><ClipboardList size={25}/><strong>还没有订单记录</strong><span>先添加客户，再创建第一笔订单。</span><Link className="btn" href="/dashboard/customers">添加客户</Link></div>}
        </section>
      </main>
    </div>
  </>;
}
