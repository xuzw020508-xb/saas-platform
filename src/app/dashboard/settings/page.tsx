import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { updateOrganization } from "./actions";
import { Building2, ShieldCheck } from "lucide-react";
const currencies=["USD","EUR","GBP","CAD","AUD","CNY","JPY","HKD","SGD"];
export default async function SettingsPage(){
 const supabase=await createClient();const {data:{user}}=await supabase.auth.getUser();if(!user)redirect("/login");
 const {data:m}=await supabase.from("organization_members").select("organization_id,role").eq("user_id",user.id).eq("is_active",true).limit(1).maybeSingle();if(!m)redirect("/dashboard");
 const {data:org}=await supabase.from("organizations").select("name,base_currency,created_at").eq("id",m.organization_id).maybeSingle();if(!org)redirect("/dashboard");
 const owner=m.role==="owner";
 return <><header className="appbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><Link className="btn secondary" href="/dashboard">返回总览</Link></header><main className="app-main standalone"><div className="page-heading"><div><div className="eyebrow">WORKSPACE SETTINGS</div><h1>企业设置</h1><p>管理企业名称与默认记账币种。</p></div><span className="date-chip">{m.role}</span></div><section className="content-panel"><div className="panel-heading"><div><h2><Building2 size={17}/> 基本信息</h2><p>企业基础信息会影响业务页面的默认展示。</p></div></div><form action={updateOrganization} className="customer-form"><label>企业名称<input name="name" defaultValue={org.name} required minLength={2} maxLength={100} disabled={!owner}/></label><label>基础币种<select name="base_currency" defaultValue={org.base_currency.trim()} disabled={!owner}>{currencies.map(c=><option key={c} value={c}>{c}</option>)}</select></label>{owner?<button className="btn">保存设置</button>:<p className="notice">只有企业所有者可以修改企业信息。</p>}</form></section><section className="content-panel"><div className="panel-heading"><div><h2><ShieldCheck size={17}/> 企业安全说明</h2><p>组织隔离和数据访问仍以 Supabase RLS 策略为最终边界。</p></div></div><div className="role-grid"><article><strong>企业 ID</strong><span>{m.organization_id}</span></article><article><strong>创建日期</strong><span>{new Date(org.created_at).toLocaleDateString("zh-CN")}</span></article><article><strong>当前身份</strong><span>{m.role}</span></article></div><p className="notice">修改基础币种只影响后续默认值和按基础币种展示的汇总，不会自动换算历史交易金额。</p></section></main></>;
}