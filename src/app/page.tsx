import Link from "next/link";
import { ArrowRight, BarChart3, ShieldCheck, Workflow } from "lucide-react";
export default function Home() {
 return <main className="shell">
  <header className="topbar"><Link className="brand" href="/"><span className="brandmark">N</span> northstar</Link><nav className="navlinks"><a href="#features">产品功能</a><a href="#about">关于平台</a><Link className="btn secondary" href="/login">登录</Link><Link className="btn" href="/signup">免费开始 <ArrowRight size={16}/></Link></nav></header>
  <section className="hero"><div><div className="eyebrow">YOUR BUSINESS, IN FOCUS</div><h1>客户、订单与现金流，<br/>在一个工作空间理清。</h1><p>Northstar 帮助成长型团队集中管理客户关系、订单状态、收款与成本。统一查看业务进展、明确团队权限，让日常运营更有依据。</p><div className="hero-actions"><Link className="btn" href="/signup">创建工作空间 <ArrowRight size={17}/></Link><Link className="btn secondary" href="/login">登录账户</Link></div></div>
  <div className="preview"><div className="preview-head"><span>业务工作空间</span><span style={{color:"#176b4b",fontSize:12}}>客户 · 订单 · 财务</span></div><div className="statgrid"><div className="stat"><small>客户管理</small><strong>客户档案</strong></div><div className="stat"><small>订单管理</small><strong>进度追踪</strong></div></div><div className="preview-list"><div>✓ 客户来源与跟进记录</div><div>✓ 订单状态与收款流水</div><div>✓ 订单成本与现金贡献估算</div><div>✓ 团队角色与审计记录</div></div></div></section>
  <section className="features" id="features"><div className="section-inner"><div className="eyebrow">BUILT FOR MOMENTUM</div><h2>让运营回归简单</h2><div className="featuregrid"><article className="feature"><BarChart3 color="#176b4b"/><h3>清晰的数据视图</h3><p>按组织汇总客户、订单和已结算收款，快速掌握业务状态。</p></article><article className="feature"><Workflow color="#176b4b"/><h3>高效工作流程</h3><p>记录客户跟进、订单进度、收款与成本，串联日常业务流程。</p></article><article className="feature"><ShieldCheck color="#176b4b"/><h3>安全账户体系</h3><p>按组织隔离数据，基于成员角色控制关键操作，并保留审计记录。</p></article></div></div></section>
  <footer className="footer" id="about">© {new Date().getFullYear()} Northstar. Built for focused work.</footer>
 </main>;
}