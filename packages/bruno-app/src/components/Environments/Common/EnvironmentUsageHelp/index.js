import React from 'react';
import Help from 'components/Help';

const EnvironmentUsageHelp = ({ placement = 'bottom', size = 14, dataTestId = 'environment-usage-help' }) => {
  return (
    <Help width={380} placement={placement} size={size} dataTestId={dataTestId}>
      <div className="text-left leading-relaxed">
        <div className="font-semibold mb-1.5">环境变量使用说明</div>
        <div
          className="mb-2.5 rounded px-2.5 py-2"
          style={{
            backgroundColor: 'rgba(245, 158, 11, 0.14)',
            border: '1px solid rgba(245, 158, 11, 0.45)',
            borderLeft: '3px solid #ea580c'
          }}
        >
          <div className="font-bold mb-1" style={{ color: '#ea580c' }}>
            ★ 新建多套环境（如 prod / dev）不用重复手敲变量！
          </div>
          <div className="space-y-1">
            <div>
              1. 每个环境是独立文件，<strong>直接新建默认是空的</strong>。
            </div>
            <div>
              2. 先配好一套环境（例如 <code>prod</code> 里配 <code>baseUrl</code>），然后
              <strong style={{ color: '#ea580c' }}>直接点该环境右侧「...」→ 复制（或点详情页右上角复制图标）</strong>
              改成 <code>dev</code>，所有变量名自动带过去，只需改 IP 值！
            </div>
            <div>
              3. 也可点详情页右上角<strong style={{ color: '#ea580c' }}>树形继承图标</strong>继承父环境，只覆盖不同项。接口 URL 写 <code>{'{{baseUrl}}/xxx'}</code>，右上角切环境即可自动切 IP。
            </div>
          </div>
        </div>
        <ul className="list-disc pl-4 space-y-1">
          <li>
            <strong>引用方式</strong>：在 URL、参数、请求头、Body、认证中使用 <code>{'{{变量名}}'}</code>；读取本地 <code>.env</code> 文件用 <code>{'{{process.env.变量名}}'}</code>。
          </li>
          <li>
            <strong>集合 vs 全局</strong>：集合环境仅对当前集合生效（保存在集合目录，可随 Git 共享）；全局环境跨所有集合共用。
          </li>
          <li>
            <strong>优先级（高 → 低）</strong>：运行时变量 &gt; 集合环境 &gt; 全局环境 &gt; 集合变量 &gt; 文件夹变量。
          </li>
          <li>
            <strong>密钥（Secret）</strong>：勾选 Secret 的变量值仅保存在本机，不会写入集合文件，避免密码/Token 进 Git。
          </li>
          <li>
            <strong>脚本读写</strong>：<code>bru.getEnvVar(&apos;key&apos;)</code> / <code>bru.setEnvVar(&apos;key&apos;, val)</code>（全局用 <code>getGlobalEnvVar</code> / <code>setGlobalEnvVar</code>）。
          </li>
        </ul>
      </div>
    </Help>
  );
};

export default EnvironmentUsageHelp;
