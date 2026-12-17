<template>
  <div class="ew-page">
    <div class="ew-layout">
      <!-- ==================== 左侧列（280px） ==================== -->
      <aside class="ew-left">
        <!-- 顶部园区节点选择卡 -->
        <section class="ew-node-card">
          <div class="ew-node-card__decor" aria-hidden="true" />
          <el-popover
            v-model:visible="nodePopoverVisible"
            placement="bottom-start"
            :width="248"
            trigger="click"
            :show-arrow="false"
            :offset="6"
            popper-class="ew-node-popover"
          >
            <template #reference>
              <button type="button" class="ew-node-trigger">
                <span class="ew-node-trigger__text">{{ currentNode.label }}</span>
                <span class="ew-node-trigger__caret" :class="{ 'is-open': nodePopoverVisible }" />
              </button>
            </template>

            <div class="ew-node-panel">
              <div class="ew-node-panel__tabs">
                <span class="ew-node-panel__tab is-active">区域</span>
              </div>
              <el-input
                v-model="nodeSearchKeyword"
                placeholder="搜索用能节点"
                clearable
                size="default"
                class="ew-node-panel__search"
              >
                <template #suffix>
                  <el-icon><Search /></el-icon>
                </template>
              </el-input>
              <el-tree
                ref="nodeTreeRef"
                :data="parkTreeData"
                node-key="id"
                :props="{ label: 'label', children: 'children' }"
                :current-node-key="selectedNodeId"
                :filter-node-method="filterParkNode"
                default-expand-all
                highlight-current
                :expand-on-click-node="false"
                class="ew-node-panel__tree"
                @node-click="handleNodeSelect"
              />
            </div>
          </el-popover>

          <div class="ew-node-stats">
            <div class="ew-node-stats__item">
              <span class="ew-node-stats__label">区域</span>
              <span class="ew-node-stats__val">{{ currentNode.regionCount }}个</span>
            </div>
            <span class="ew-node-stats__divider" />
            <div class="ew-node-stats__item">
              <span class="ew-node-stats__label">租户</span>
              <span class="ew-node-stats__val">{{ currentNode.tenantCount }}家</span>
            </div>
          </div>
        </section>

        <!-- 进度分析 + 成本排名 -->
        <section class="ew-card ew-left-card">
          <div class="ew-budget-block">
            <header class="ew-card__head">
              <h2 class="ew-card__title">进度分析</h2>
              <div class="ew-seg">
                <button
                  v-for="opt in periodOptions"
                  :key="opt.value"
                  type="button"
                  :class="['ew-seg__item', { 'is-active': budgetPeriod === opt.value }]"
                  @click="budgetPeriod = opt.value"
                >
                  {{ opt.label }}
                </button>
              </div>
            </header>

            <div class="ew-budget-ring">
              <el-progress
                type="circle"
                :percentage="budgetData.percent"
                :width="150"
                :stroke-width="12"
                :color="budgetData.percent >= 90 ? '#f53f3f' : '#165dff'"
                track-color="#f2f3f5"
              >
                <template #default>
                  <div class="ew-budget-ring__inner">
                    <div class="ew-budget-ring__pct">{{ budgetData.percent }}%</div>
                    <div class="ew-budget-ring__label">预算进度</div>
                  </div>
                </template>
              </el-progress>
            </div>

            <div class="ew-budget-summary">
              <span class="ew-budget-summary__actual">{{ budgetData.actual }}</span>
              <span class="ew-budget-summary__unit">万元</span>
              <span class="ew-budget-summary__sep">/</span>
              <span class="ew-budget-summary__total">{{ budgetData.target }}</span>
              <span class="ew-budget-summary__unit is-muted">万元</span>
            </div>
          </div>

          <div class="ew-rank-block">
            <div class="ew-underline-tabs">
              <button
                type="button"
                :class="['ew-underline-tabs__item', { 'is-active': costRankTab === 'region' }]"
                @click="switchCostRankTab('region')"
              >
                区域成本排名
              </button>
              <button
                type="button"
                :class="['ew-underline-tabs__item', { 'is-active': costRankTab === 'tenant' }]"
                @click="switchCostRankTab('tenant')"
              >
                租户成本排名
              </button>
            </div>

            <div class="ew-rank-table">
              <div class="ew-rank-table__head ew-rank-table__head--4">
                <span>排名</span>
                <span>{{ costRankTab === 'region' ? '区域名称' : '租户名称' }}</span>
                <span class="is-right">费用(万元)</span>
                <span class="is-right">占比</span>
              </div>

              <div v-if="costRankPageRows.length" class="ew-rank-table__body">
                <div
                  v-for="(row, idx) in costRankPageRows"
                  :key="row.name"
                  class="ew-rank-table__row ew-rank-table__row--4"
                >
                  <span
                    class="ew-rank-badge"
                    :class="rankBadgeClass((costRankPage - 1) * rankPageSize + idx + 1)"
                  >
                    {{ (costRankPage - 1) * rankPageSize + idx + 1 }}
                  </span>
                  <span class="ew-rank-name" :title="row.name">{{ row.name }}</span>
                  <span class="is-right ew-rank-num">{{ row.cost.toFixed(2) }}</span>
                  <span class="is-right ew-rank-ratio">{{ row.ratio.toFixed(1) }}%</span>
                </div>
              </div>
              <div v-else class="ew-empty">
                <svg class="ew-empty__icon" viewBox="0 0 88 76" fill="none" aria-hidden="true">
                  <path d="M22 33L44 23L66 33V57L44 67L22 57V33Z" fill="#E8ECF3" />
                  <path d="M22 33L44 43V67L22 57V33Z" fill="#DFE5EE" />
                  <path d="M66 33L44 43V67L66 57V33Z" fill="#EEF2F8" />
                  <path d="M22 33L11 26L33 16L44 23L22 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                  <path d="M66 33L77 26L55 16L44 23L66 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                  <path d="M22 33L44 43L34 50L12 40L22 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                  <path d="M66 33L44 43L54 50L76 40L66 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                  <path d="M44 26C44 17 50 11 58 9" stroke="#C9D2E0" stroke-width="1.2" stroke-dasharray="3 3" stroke-linecap="round" />
                  <path d="M54 6L61 8.5L56.5 14L55.5 10.5L54 6Z" fill="#D5DCE8" />
                </svg>
                <span class="ew-empty__text">暂无内容</span>
              </div>

              <div class="ew-mini-pager">
                <button
                  type="button"
                  class="ew-mini-pager__btn"
                  :disabled="costRankPage <= 1"
                  aria-label="上一页"
                  @click="costRankPage--"
                >
                  <el-icon><ArrowLeft /></el-icon>
                </button>
                <span class="ew-mini-pager__num is-active">{{ costRankPage }}</span>
                <span v-if="costRankTotalPages > 1" class="ew-mini-pager__total">/ {{ costRankTotalPages }}</span>
                <button
                  type="button"
                  class="ew-mini-pager__btn"
                  :disabled="costRankPage >= costRankTotalPages"
                  aria-label="下一页"
                  @click="costRankPage++"
                >
                  <el-icon><ArrowRight /></el-icon>
                </button>
              </div>
            </div>
          </div>
        </section>
      </aside>

      <!-- ==================== 右侧主工作区 ==================== -->
      <div class="ew-main">
        <!-- 顶部：用能实时监控（物流园区水电 6 项核心指标，3×2 网格） -->
        <section class="ew-card ew-monitor-card">
          <header class="ew-card__head">
            <h2 class="ew-card__title">用能实时监控</h2>
            <div class="ew-seg">
              <button
                v-for="opt in periodOptions"
                :key="opt.value"
                type="button"
                :class="['ew-seg__item', { 'is-active': monitorPeriod === opt.value }]"
                @click="monitorPeriod = opt.value"
              >
                {{ opt.label }}
              </button>
            </div>
          </header>

          <div class="ew-kpi-grid">
            <div v-for="item in monitorMetrics" :key="item.key" class="ew-kpi-item">
              <div class="ew-kpi-item__left">
                <div class="ew-kpi-item__name" :title="item.label">{{ item.label }}</div>
                <div class="ew-kpi-item__value-row">
                  <span class="ew-kpi-item__val" :title="`${item.value} ${item.unit}`">{{ item.value }}</span>
                  <span class="ew-kpi-item__unit">{{ item.unit }}</span>
                </div>
              </div>
              <div class="ew-kpi-item__right">
                <span class="ew-kpi-item__yoy-label">同比</span>
                <span
                  class="ew-kpi-item__yoy-val"
                  :class="item.yoy > 0 ? 'is-rise' : item.yoy < 0 ? 'is-fall' : 'is-flat'"
                >
                  <span>{{ Math.abs(item.yoy).toFixed(1) }}%</span>
                  <svg v-if="item.yoy > 0" class="ew-yoy-arrow" viewBox="0 0 10 12" fill="none" aria-hidden="true">
                    <path d="M5 1.5L8.5 5.5H6.2V10.5H3.8V5.5H1.5L5 1.5Z" fill="currentColor" />
                  </svg>
                  <svg v-else-if="item.yoy < 0" class="ew-yoy-arrow" viewBox="0 0 10 12" fill="none" aria-hidden="true">
                    <path d="M5 10.5L1.5 6.5H3.8V1.5H6.2V6.5H8.5L5 10.5Z" fill="currentColor" />
                  </svg>
                </span>
              </div>
            </div>
          </div>
        </section>

        <!-- 下半区：中间分析列 + 右侧碳排与能耗排名列 -->
        <div class="ew-lower">
          <div class="ew-center">
            <!-- 用能成本趋势分析 -->
            <section class="ew-card ew-trend-card">
              <header class="ew-card__head">
                <h2 class="ew-card__title">用能成本趋势分析</h2>
              </header>

              <div class="ew-filter-bar">
                <div class="ew-compound-select ew-compound-select--region">
                  <span class="ew-compound-select__label">区域</span>
                  <el-select
                    v-model="trendQuery.region"
                    placeholder="全部"
                    size="default"
                    class="ew-compound-select__input"
                  >
                    <el-option label="全部" value="all" />
                    <el-option
                      v-for="node in flatParkNodes"
                      :key="node.id"
                      :label="node.label"
                      :value="node.id"
                    />
                  </el-select>
                </div>

                <div class="ew-compound-select ew-compound-select--energy">
                  <span class="ew-compound-select__label">能源</span>
                  <el-select
                    v-model="trendQuery.energyType"
                    size="default"
                    class="ew-compound-select__input"
                  >
                    <el-option label="全部" value="all" />
                    <el-option label="电费" value="electric" />
                    <el-option label="水费" value="water" />
                  </el-select>
                </div>

                <div class="ew-compound-date">
                  <el-select
                    v-model="trendQuery.granularity"
                    size="default"
                    class="ew-compound-date__gran"
                  >
                    <el-option label="日" value="day" />
                    <el-option label="月" value="month" />
                    <el-option label="年" value="year" />
                    <el-option label="时" value="hour" />
                  </el-select>
                  <el-date-picker
                    v-if="trendQuery.granularity === 'day' || trendQuery.granularity === 'hour'"
                    v-model="trendQuery.dateRange"
                    type="daterange"
                    range-separator="-"
                    start-placeholder="开始日期"
                    end-placeholder="结束日期"
                    value-format="YYYY-MM-DD"
                    :clearable="false"
                    class="ew-compound-date__picker"
                  />
                  <el-date-picker
                    v-else-if="trendQuery.granularity === 'month'"
                    v-model="trendQuery.monthRange"
                    type="monthrange"
                    range-separator="-"
                    start-placeholder="开始月份"
                    end-placeholder="结束月份"
                    value-format="YYYY-MM"
                    :clearable="false"
                    class="ew-compound-date__picker"
                  />
                  <div v-else class="ew-year-range">
                    <el-date-picker
                      v-model="trendQuery.yearStart"
                      type="year"
                      placeholder="开始年份"
                      value-format="YYYY"
                      :clearable="false"
                      class="ew-year-range__item"
                    />
                    <span class="ew-year-range__sep">-</span>
                    <el-date-picker
                      v-model="trendQuery.yearEnd"
                      type="year"
                      placeholder="结束年份"
                      value-format="YYYY"
                      :clearable="false"
                      class="ew-year-range__item"
                    />
                  </div>
                </div>

                <div class="ew-filter-actions">
                  <el-button type="primary" plain @click="applyTrendQuery">查询</el-button>
                  <el-button @click="resetTrendQuery">重置</el-button>
                </div>
              </div>

              <!-- 双轴柱线组合图 -->
              <div class="ew-chart-wrap" @mouseleave="hoveredBarIndex = null">
                <div class="ew-chart-legend">
                  <span class="ew-chart-legend__item">
                    <i class="ew-chart-legend__dot" />
                    {{ trendBarLegendLabel }}
                  </span>
                  <span class="ew-chart-legend__item">
                    <i class="ew-chart-legend__line-dot" />
                    碳排放量
                  </span>
                </div>

                <div class="ew-chart-units">
                  <span>单位(万元)</span>
                  <span>单位(tCO₂)</span>
                </div>

                <div ref="chartCanvasRef" class="ew-chart-canvas">
                  <svg class="ew-chart-svg" :viewBox="`0 0 ${chartW} ${chartH}`">
                    <defs>
                      <linearGradient id="ewBarGrad" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stop-color="#366eff" />
                        <stop offset="55%" stop-color="#6b96ff" stop-opacity="0.72" />
                        <stop offset="100%" stop-color="#9cb9ff" stop-opacity="0.12" />
                      </linearGradient>
                    </defs>

                    <!-- 水平虚线网格 & 左右刻度 -->
                    <g v-for="(tick, idx) in leftTicks" :key="`grid-${idx}`">
                      <line
                        :x1="padLeft"
                        :x2="chartW - padRight"
                        :y1="tick.y"
                        :y2="tick.y"
                        stroke="#e5e8ef"
                        stroke-width="1"
                        :stroke-dasharray="idx === leftTicks.length - 1 ? undefined : '4 4'"
                      />
                      <text
                        :x="padLeft - 8"
                        :y="tick.y + 4"
                        text-anchor="end"
                        class="ew-axis-text"
                      >
                        {{ tick.label }}
                      </text>
                    </g>

                    <g v-for="(tick, idx) in rightTicks" :key="`rtick-${idx}`">
                      <text
                        :x="chartW - padRight + 8"
                        :y="tick.y + 4"
                        text-anchor="start"
                        class="ew-axis-text"
                      >
                        {{ tick.label }}
                      </text>
                    </g>

                    <!-- 悬停背景列 -->
                    <rect
                      v-if="hoveredBarIndex !== null && chartPoints[hoveredBarIndex]"
                      :x="chartPoints[hoveredBarIndex].bandX"
                      :y="padTop"
                      :width="chartPoints[hoveredBarIndex].bandW"
                      :height="plotH"
                      fill="rgba(22, 93, 255, 0.05)"
                    />

                    <!-- 柱状图（顶部圆角渐变） -->
                    <g v-for="(pt, idx) in chartPoints" :key="`bar-${pt.label}-${idx}`">
                      <path
                        v-if="pt.barH > 0"
                        :d="roundedTopBarPath(pt.barX, pt.barY, pt.barW, pt.barH, Math.min(8, pt.barW / 2, pt.barH))"
                        fill="url(#ewBarGrad)"
                      />
                      <text
                        v-if="pt.displayCost > 0 && shouldShowBarLabel(idx, chartPoints.length)"
                        :x="pt.cx"
                        :y="pt.barY - 5"
                        text-anchor="middle"
                        class="ew-bar-label"
                      >
                        {{ pt.displayCost }}
                      </text>
                    </g>

                    <!-- 碳排放量折线 -->
                    <polyline
                      v-if="carbonPolyline"
                      :points="carbonPolyline"
                      fill="none"
                      stroke="#f77234"
                      stroke-width="1.8"
                      stroke-linejoin="round"
                      stroke-linecap="round"
                    />
                    <circle
                      v-if="hoveredBarIndex !== null && chartPoints[hoveredBarIndex]"
                      :cx="chartPoints[hoveredBarIndex].cx"
                      :cy="chartPoints[hoveredBarIndex].carbonY"
                      r="4"
                      fill="#ffffff"
                      stroke="#f77234"
                      stroke-width="2"
                    />

                    <!-- X 轴刻度文案 -->
                    <g v-for="(pt, idx) in chartPoints" :key="`xlabel-${idx}`">
                      <text
                        v-if="shouldShowXAxisLabel(idx, chartPoints.length)"
                        :x="pt.cx"
                        :y="chartH - 6"
                        text-anchor="middle"
                        class="ew-axis-text"
                      >
                        {{ pt.label }}
                      </text>
                    </g>

                    <!-- 交互热区 -->
                    <rect
                      v-for="(pt, idx) in chartPoints"
                      :key="`hit-${idx}`"
                      :x="pt.bandX"
                      :y="padTop"
                      :width="pt.bandW"
                      :height="plotH"
                      fill="transparent"
                      class="ew-chart-hit"
                      @mouseenter="hoveredBarIndex = idx"
                    />
                  </svg>

                  <!-- 悬浮提示卡 -->
                  <div
                    v-if="hoveredBarIndex !== null && chartPoints[hoveredBarIndex]"
                    class="ew-chart-tooltip"
                    :style="tooltipPosStyle"
                  >
                    <div class="ew-chart-tooltip__title">{{ chartPoints[hoveredBarIndex].label }}</div>
                    <div v-if="appliedTrend.energyType === 'all'" class="ew-chart-tooltip__row">
                      <i class="ew-chart-legend__dot" />
                      <span>能源总费</span>
                      <strong>{{ chartPoints[hoveredBarIndex].totalCost }} 万元</strong>
                    </div>
                    <div v-if="appliedTrend.energyType !== 'water'" class="ew-chart-tooltip__row">
                      <i class="ew-chart-tooltip__dot-blue" />
                      <span>电费</span>
                      <strong>{{ chartPoints[hoveredBarIndex].electricCost }} 万元</strong>
                    </div>
                    <div v-if="appliedTrend.energyType !== 'electric'" class="ew-chart-tooltip__row">
                      <i class="ew-chart-tooltip__dot-cyan" />
                      <span>水费</span>
                      <strong>{{ chartPoints[hoveredBarIndex].waterCost }} 万元</strong>
                    </div>
                    <div class="ew-chart-tooltip__row">
                      <i class="ew-chart-tooltip__dot-orange" />
                      <span>碳排放量</span>
                      <strong>{{ chartPoints[hoveredBarIndex].carbon }} tCO₂</strong>
                    </div>
                  </div>
                </div>
              </div>
            </section>

            <!-- 区域/租户用能对比分析 -->
            <section class="ew-card ew-compare-card">
              <header class="ew-card__head">
                <h2 class="ew-card__title">区域/租户用能对比分析</h2>
                <div class="ew-seg">
                  <button
                    v-for="opt in periodOptions"
                    :key="opt.value"
                    type="button"
                    :class="['ew-seg__item', { 'is-active': comparePeriod === opt.value }]"
                    @click="comparePeriod = opt.value"
                  >
                    {{ opt.label }}
                  </button>
                </div>
              </header>

              <div class="ew-filter-bar ew-filter-bar--compare">
                <div class="ew-compound-select ew-compound-select--sm">
                  <span class="ew-compound-select__label">对比维度</span>
                  <el-select
                    v-model="compareQuery.dimension"
                    size="default"
                    class="ew-compound-select__input"
                    @change="compareQuery.target = 'all'"
                  >
                    <el-option label="按区域" value="region" />
                    <el-option label="按租户" value="tenant" />
                  </el-select>
                </div>

                <div class="ew-compound-select ew-compound-select--sm">
                  <span class="ew-compound-select__label">能源指标</span>
                  <el-select
                    v-model="compareQuery.metric"
                    size="default"
                    class="ew-compound-select__input"
                  >
                    <el-option label="综合费用" value="totalCost" />
                    <el-option label="电费" value="electricCost" />
                    <el-option label="水费" value="waterCost" />
                    <el-option label="用电量" value="electricUsage" />
                    <el-option label="用水量" value="waterUsage" />
                  </el-select>
                </div>

                <div class="ew-compound-select ew-compound-select--target">
                  <span class="ew-compound-select__label">
                    {{ compareQuery.dimension === 'region' ? '区域名称' : '租户名称' }}
                  </span>
                  <el-select
                    v-model="compareQuery.target"
                    placeholder="全部"
                    size="default"
                    class="ew-compound-select__input"
                  >
                    <el-option label="全部" value="all" />
                    <el-option
                      v-for="opt in compareTargetOptions"
                      :key="opt.id"
                      :label="opt.name"
                      :value="opt.id"
                    />
                  </el-select>
                </div>

                <div class="ew-filter-actions">
                  <el-button type="primary" plain @click="applyCompareQuery">查询</el-button>
                  <el-button @click="resetCompareQuery">重置</el-button>
                </div>
              </div>

              <!-- 对比柱状图 -->
              <div class="ew-compare-body" @mouseleave="hoveredCompareIndex = null">
                <div v-if="compareChartPoints.length" class="ew-compare-chart-wrap">
                  <div class="ew-chart-legend">
                    <span class="ew-chart-legend__item">
                      <i class="ew-chart-legend__dot" />
                      本期{{ compareMetricMeta.label }}
                    </span>
                    <span class="ew-chart-legend__item">
                      <i class="ew-chart-legend__dot-prev" />
                      同期{{ compareMetricMeta.label }}
                    </span>
                    <span class="ew-chart-legend__item">
                      <i class="ew-chart-legend__dash" />
                      均值({{ compareAverageText }} {{ compareMetricMeta.unit }})
                    </span>
                  </div>

                  <div class="ew-chart-units">
                    <span>单位({{ compareMetricMeta.unit }})</span>
                    <span class="ew-compare-subhint">
                      {{ appliedCompare.dimension === 'region' ? '按区域横向对比' : '按租户 Top 6 对比' }}
                    </span>
                  </div>

                  <div ref="compareCanvasRef" class="ew-compare-canvas">
                    <svg class="ew-chart-svg" :viewBox="`0 0 ${compareW} ${compareH}`">
                      <defs>
                        <linearGradient id="ewCompareCurGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#165dff" />
                          <stop offset="100%" stop-color="#6b96ff" stop-opacity="0.72" />
                        </linearGradient>
                        <linearGradient id="ewComparePrevGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stop-color="#b8cdfa" />
                          <stop offset="100%" stop-color="#dce7fd" stop-opacity="0.75" />
                        </linearGradient>
                      </defs>

                      <!-- 网格与 Y 轴刻度 -->
                      <g v-for="(tick, idx) in compareTicks" :key="`cgrid-${idx}`">
                        <line
                          :x1="cPadLeft"
                          :x2="compareW - cPadRight"
                          :y1="tick.y"
                          :y2="tick.y"
                          stroke="#e5e8ef"
                          stroke-width="1"
                          :stroke-dasharray="idx === compareTicks.length - 1 ? undefined : '4 4'"
                        />
                        <text
                          :x="cPadLeft - 8"
                          :y="tick.y + 4"
                          text-anchor="end"
                          class="ew-axis-text"
                        >
                          {{ tick.label }}
                        </text>
                      </g>

                      <!-- 均值参考虚线 -->
                      <line
                        v-if="compareAverageY !== null"
                        :x1="cPadLeft"
                        :x2="compareW - cPadRight"
                        :y1="compareAverageY"
                        :y2="compareAverageY"
                        stroke="#0fc6c2"
                        stroke-width="1.2"
                        stroke-dasharray="5 4"
                      />

                      <!-- 悬停列背景 -->
                      <rect
                        v-if="hoveredCompareIndex !== null && compareChartPoints[hoveredCompareIndex]"
                        :x="compareChartPoints[hoveredCompareIndex].bandX"
                        :y="cPadTop"
                        :width="compareChartPoints[hoveredCompareIndex].bandW"
                        :height="cPlotH"
                        fill="rgba(22, 93, 255, 0.045)"
                      />

                      <!-- 分组双柱（本期 + 同期） -->
                      <g v-for="(pt, idx) in compareChartPoints" :key="`cbar-${pt.id}-${idx}`">
                        <path
                          v-if="pt.curH > 0"
                          :d="roundedTopBarPath(pt.curX, pt.curY, pt.barW, pt.curH, Math.min(6, pt.barW / 2, pt.curH))"
                          fill="url(#ewCompareCurGrad)"
                        />
                        <text
                          v-if="pt.current > 0"
                          :x="pt.curX + pt.barW / 2"
                          :y="pt.curY - 5"
                          text-anchor="middle"
                          class="ew-bar-label"
                        >
                          {{ pt.currentText }}
                        </text>
                        <path
                          v-if="pt.prevH > 0"
                          :d="roundedTopBarPath(pt.prevX, pt.prevY, pt.barW, pt.prevH, Math.min(6, pt.barW / 2, pt.prevH))"
                          fill="url(#ewComparePrevGrad)"
                        />
                        <text
                          :x="pt.cx"
                          :y="compareH - 8"
                          text-anchor="middle"
                          class="ew-axis-text"
                        >
                          {{ pt.shortName }}
                        </text>
                      </g>

                      <!-- 交互热区 -->
                      <rect
                        v-for="(pt, idx) in compareChartPoints"
                        :key="`chit-${idx}`"
                        :x="pt.bandX"
                        :y="cPadTop"
                        :width="pt.bandW"
                        :height="cPlotH"
                        fill="transparent"
                        class="ew-chart-hit"
                        @mouseenter="hoveredCompareIndex = idx"
                      />
                    </svg>

                    <!-- 对比悬浮提示 -->
                    <div
                      v-if="hoveredCompareIndex !== null && compareChartPoints[hoveredCompareIndex]"
                      class="ew-chart-tooltip"
                      :style="compareTooltipPosStyle"
                    >
                      <div class="ew-chart-tooltip__title">
                        {{ compareChartPoints[hoveredCompareIndex].name }}
                      </div>
                      <div class="ew-chart-tooltip__row">
                        <i class="ew-chart-legend__dot" />
                        <span>本期{{ compareMetricMeta.label }}</span>
                        <strong>
                          {{ compareChartPoints[hoveredCompareIndex].currentText }} {{ compareMetricMeta.unit }}
                        </strong>
                      </div>
                      <div class="ew-chart-tooltip__row">
                        <i class="ew-chart-legend__dot-prev" />
                        <span>同期{{ compareMetricMeta.label }}</span>
                        <strong>
                          {{ compareChartPoints[hoveredCompareIndex].previousText }} {{ compareMetricMeta.unit }}
                        </strong>
                      </div>
                      <div class="ew-chart-tooltip__row">
                        <i class="ew-chart-tooltip__dot-cyan" />
                        <span>同比变化</span>
                        <strong
                          :class="
                            compareChartPoints[hoveredCompareIndex].yoy > 0
                              ? 'is-rise-text'
                              : compareChartPoints[hoveredCompareIndex].yoy < 0
                                ? 'is-fall-text'
                                : ''
                          "
                        >
                          {{ compareChartPoints[hoveredCompareIndex].yoy > 0 ? '+' : '' }}{{ compareChartPoints[hoveredCompareIndex].yoy.toFixed(1) }}%
                        </strong>
                      </div>
                      <div class="ew-chart-tooltip__divider" />
                      <div class="ew-chart-tooltip__subrow">
                        <span>电费 {{ compareChartPoints[hoveredCompareIndex].electricCost.toFixed(2) }} 万元</span>
                        <span>水费 {{ compareChartPoints[hoveredCompareIndex].waterCost.toFixed(2) }} 万元</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div v-else class="ew-empty ew-empty--compare">
                  <svg class="ew-empty__icon" viewBox="0 0 88 76" fill="none" aria-hidden="true">
                    <path d="M22 33L44 23L66 33V57L44 67L22 57V33Z" fill="#E8ECF3" />
                    <path d="M22 33L44 43V67L22 57V33Z" fill="#DFE5EE" />
                    <path d="M66 33L44 43V67L66 57V33Z" fill="#EEF2F8" />
                    <path d="M22 33L11 26L33 16L44 23L22 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                    <path d="M66 33L77 26L55 16L44 23L66 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                    <path d="M22 33L44 43L34 50L12 40L22 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                    <path d="M66 33L44 43L54 50L76 40L66 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                    <path d="M44 26C44 17 50 11 58 9" stroke="#C9D2E0" stroke-width="1.2" stroke-dasharray="3 3" stroke-linecap="round" />
                    <path d="M54 6L61 8.5L56.5 14L55.5 10.5L54 6Z" fill="#D5DCE8" />
                  </svg>
                  <span class="ew-empty__text">暂无内容</span>
                </div>
              </div>
            </section>
          </div>

          <!-- ==================== 右侧列（280px）：碳管理进度 + 能耗排名 ==================== -->
          <aside class="ew-right">
            <section class="ew-card ew-right-card">
              <div class="ew-carbon-block">
                <header class="ew-card__head">
                  <h2 class="ew-card__title">碳管理进度</h2>
                  <div class="ew-seg">
                    <button
                      v-for="opt in periodOptions"
                      :key="opt.value"
                      type="button"
                      :class="['ew-seg__item', { 'is-active': carbonPeriod === opt.value }]"
                      @click="carbonPeriod = opt.value"
                    >
                      {{ opt.label }}
                    </button>
                  </div>
                </header>

                <div class="ew-carbon-item">
                  <div class="ew-carbon-item__head">
                    <span class="ew-carbon-item__label">
                      碳排放 ({{ carbonProgress.emissionValue }} / {{ carbonProgress.emissionQuota }} tCO₂)
                    </span>
                    <span class="ew-carbon-item__pct">{{ carbonProgress.emissionPercent }}%</span>
                  </div>
                  <el-progress
                    :percentage="carbonProgress.emissionPercent"
                    :stroke-width="12"
                    :show-text="false"
                    :color="carbonProgress.emissionPercent >= 90 ? '#f53f3f' : '#165dff'"
                  />
                </div>

                <div class="ew-carbon-item">
                  <div class="ew-carbon-item__head">
                    <span class="ew-carbon-item__label">
                      能耗定额 ({{ carbonProgress.energyValue }} / {{ carbonProgress.energyQuota }} 万kgce)
                    </span>
                    <span class="ew-carbon-item__pct">{{ carbonProgress.energyPercent }}%</span>
                  </div>
                  <el-progress
                    :percentage="carbonProgress.energyPercent"
                    :stroke-width="12"
                    :show-text="false"
                    :color="carbonProgress.energyPercent >= 90 ? '#f53f3f' : '#0fc6c2'"
                  />
                </div>
              </div>

              <div class="ew-rank-block">
                <div class="ew-underline-tabs">
                  <button
                    type="button"
                    :class="['ew-underline-tabs__item', { 'is-active': energyRankTab === 'region' }]"
                    @click="switchEnergyRankTab('region')"
                  >
                    区域能耗排名
                  </button>
                  <button
                    type="button"
                    :class="['ew-underline-tabs__item', { 'is-active': energyRankTab === 'tenant' }]"
                    @click="switchEnergyRankTab('tenant')"
                  >
                    租户能耗排名
                  </button>
                </div>

                <div class="ew-rank-table">
                  <div class="ew-rank-table__head ew-rank-table__head--3">
                    <span>排名</span>
                    <span>{{ energyRankTab === 'region' ? '区域名称' : '租户名称' }}</span>
                    <span class="is-right">能耗(万kgce)</span>
                  </div>

                  <div v-if="energyRankPageRows.length" class="ew-rank-table__body">
                    <div
                      v-for="(row, idx) in energyRankPageRows"
                      :key="row.name"
                      class="ew-rank-table__row ew-rank-table__row--3"
                    >
                      <span
                        class="ew-rank-badge"
                        :class="rankBadgeClass((energyRankPage - 1) * rankPageSize + idx + 1)"
                      >
                        {{ (energyRankPage - 1) * rankPageSize + idx + 1 }}
                      </span>
                      <span class="ew-rank-name" :title="row.name">{{ row.name }}</span>
                      <span class="is-right ew-rank-num">{{ row.quantity.toFixed(2) }}</span>
                    </div>
                  </div>
                  <div v-else class="ew-empty">
                    <svg class="ew-empty__icon" viewBox="0 0 88 76" fill="none" aria-hidden="true">
                      <path d="M22 33L44 23L66 33V57L44 67L22 57V33Z" fill="#E8ECF3" />
                      <path d="M22 33L44 43V67L22 57V33Z" fill="#DFE5EE" />
                      <path d="M66 33L44 43V67L66 57V33Z" fill="#EEF2F8" />
                      <path d="M22 33L11 26L33 16L44 23L22 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                      <path d="M66 33L77 26L55 16L44 23L66 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                      <path d="M22 33L44 43L34 50L12 40L22 33Z" fill="#F7F9FC" stroke="#E2E7F0" stroke-width="1" />
                      <path d="M66 33L44 43L54 50L76 40L66 33Z" fill="#F4F6FA" stroke="#E2E7F0" stroke-width="1" />
                      <path d="M44 26C44 17 50 11 58 9" stroke="#C9D2E0" stroke-width="1.2" stroke-dasharray="3 3" stroke-linecap="round" />
                      <path d="M54 6L61 8.5L56.5 14L55.5 10.5L54 6Z" fill="#D5DCE8" />
                    </svg>
                    <span class="ew-empty__text">暂无内容</span>
                  </div>

                  <div class="ew-mini-pager">
                    <button
                      type="button"
                      class="ew-mini-pager__btn"
                      :disabled="energyRankPage <= 1"
                      aria-label="上一页"
                      @click="energyRankPage--"
                    >
                      <el-icon><ArrowLeft /></el-icon>
                    </button>
                    <span class="ew-mini-pager__num is-active">{{ energyRankPage }}</span>
                    <span v-if="energyRankTotalPages > 1" class="ew-mini-pager__total">/ {{ energyRankTotalPages }}</span>
                    <button
                      type="button"
                      class="ew-mini-pager__btn"
                      :disabled="energyRankPage >= energyRankTotalPages"
                      aria-label="下一页"
                      @click="energyRankPage++"
                    >
                      <el-icon><ArrowRight /></el-icon>
                    </button>
                  </div>
                </div>
              </div>
            </section>
          </aside>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import type { ElTree } from 'element-plus'
import { ArrowLeft, ArrowRight, Search } from '@element-plus/icons-vue'

type PeriodKey = 'day' | 'month' | 'year'
type GranularityKey = 'day' | 'month' | 'year' | 'hour'
type EnergyFilterKey = 'all' | 'electric' | 'water'
type CompareDimensionKey = 'region' | 'tenant'
type CompareMetricKey = 'totalCost' | 'electricCost' | 'waterCost' | 'electricUsage' | 'waterUsage'

interface ParkTreeNode {
  id: string
  label: string
  regionCount: number
  tenantCount: number
  children?: ParkTreeNode[]
}

interface EnergyUnitRecord {
  id: string
  name: string
  shortName: string
  parentIds: string[]
  // 以下为「本月」基准口径数据，本日/本年按系数折算
  electricCost: number // 万元
  waterCost: number // 万元
  electricUsage: number // 万kWh
  waterUsage: number // 万m³
  energyKgce: number // 万kgce
  carbon: number // tCO₂
  yoyElectric: number // %
  yoyWater: number // %
}

interface MonitorMetric {
  key: string
  label: string
  value: string
  unit: string
  yoy: number
}

interface TrendDatum {
  label: string
  electricCost: number
  waterCost: number
  totalCost: number
  carbon: number
}

interface CostRankRow {
  id: string
  name: string
  cost: number
  ratio: number
}

interface EnergyRankRow {
  id: string
  name: string
  quantity: number
}

const periodOptions: Array<{ label: string; value: PeriodKey }> = [
  { label: '本日', value: 'day' },
  { label: '本月', value: 'month' },
  { label: '本年', value: 'year' },
]

// 周期折算系数（相对本月 16 天实测口径）
const periodScaleMap: Record<PeriodKey, number> = {
  day: 0.068,
  month: 1,
  year: 11.4,
}

// ==================== 1. 物流园区用能节点树（区域 + 租户口径） ====================
const parkTreeData: ParkTreeNode[] = [
  {
    id: 'airport-center',
    label: '东莞空港中心',
    regionCount: 4,
    tenantCount: 16,
    children: [
      {
        id: 'park-main',
        label: '主地块',
        regionCount: 2,
        tenantCount: 12,
        children: [
          { id: 'area-ct', label: 'CT楼（货站楼）', regionCount: 5, tenantCount: 7 },
          { id: 'area-ff', label: 'FF楼（货代楼）', regionCount: 4, tenantCount: 5 },
        ],
      },
      {
        id: 'park-wharf',
        label: '码头',
        regionCount: 2,
        tenantCount: 4,
        children: [
          { id: 'area-wharf-yard', label: '集装箱堆场', regionCount: 2, tenantCount: 2 },
          { id: 'area-wharf-aux', label: '码头配套用房', regionCount: 2, tenantCount: 2 },
        ],
      },
    ],
  },
]

// 4 个主区域的本月基准用能数据（合计：电费 185.03 万元，水费 12.46 万元，累计 197.49 万元）
const regionRecords: EnergyUnitRecord[] = [
  {
    id: 'area-ct',
    name: 'CT楼（货站楼）',
    shortName: 'CT楼',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 92.4,
    waterCost: 5.82,
    electricUsage: 108.71,
    waterUsage: 1.29,
    energyKgce: 13.38,
    carbon: 583.5,
    yoyElectric: 4.2,
    yoyWater: -2.1,
  },
  {
    id: 'area-ff',
    name: 'FF楼（货代楼）',
    shortName: 'FF楼',
    parentIds: ['airport-center', 'park-main', 'area-ff'],
    electricCost: 46.85,
    waterCost: 3.48,
    electricUsage: 55.12,
    waterUsage: 0.77,
    energyKgce: 6.79,
    carbon: 295.9,
    yoyElectric: -1.8,
    yoyWater: 1.5,
  },
  {
    id: 'area-wharf-yard',
    name: '集装箱堆场',
    shortName: '集装箱堆场',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-yard'],
    electricCost: 31.68,
    waterCost: 1.92,
    electricUsage: 37.27,
    waterUsage: 0.43,
    energyKgce: 4.59,
    carbon: 200.1,
    yoyElectric: 6.5,
    yoyWater: -0.9,
  },
  {
    id: 'area-wharf-aux',
    name: '码头配套用房',
    shortName: '码头配套用房',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-aux'],
    electricCost: 14.1,
    waterCost: 1.24,
    electricUsage: 16.59,
    waterUsage: 0.28,
    energyKgce: 2.04,
    carbon: 89.1,
    yoyElectric: -3.2,
    yoyWater: -4.5,
  },
]

// 选中单个叶子区域时展示下属用能功能区明细
const subZoneRecordsMap: Record<string, EnergyUnitRecord[]> = {
  'area-ct': [
    {
      id: 'ct-cold',
      name: 'CT楼-冷链作业区',
      shortName: '冷链作业区',
      parentIds: ['area-ct'],
      electricCost: 34.2,
      waterCost: 1.48,
      electricUsage: 40.24,
      waterUsage: 0.33,
      energyKgce: 4.95,
      carbon: 215.9,
      yoyElectric: 6.1,
      yoyWater: -1.2,
    },
    {
      id: 'ct-logistics',
      name: 'CT楼-物流作业区',
      shortName: '物流作业区',
      parentIds: ['area-ct'],
      electricCost: 26.8,
      waterCost: 1.65,
      electricUsage: 31.53,
      waterUsage: 0.37,
      energyKgce: 3.88,
      carbon: 169.2,
      yoyElectric: 3.4,
      yoyWater: -2.4,
    },
    {
      id: 'ct-mep',
      name: 'CT楼-机电设备区',
      shortName: '机电设备区',
      parentIds: ['area-ct'],
      electricCost: 16.4,
      waterCost: 0.92,
      electricUsage: 19.29,
      waterUsage: 0.2,
      energyKgce: 2.38,
      carbon: 103.6,
      yoyElectric: 2.2,
      yoyWater: -1.8,
    },
    {
      id: 'ct-office',
      name: 'CT楼-办公管理区',
      shortName: '办公管理区',
      parentIds: ['area-ct'],
      electricCost: 9.2,
      waterCost: 1.05,
      electricUsage: 10.82,
      waterUsage: 0.23,
      energyKgce: 1.33,
      carbon: 58.1,
      yoyElectric: -1.5,
      yoyWater: -3.0,
    },
    {
      id: 'ct-public',
      name: 'CT楼-公共及机房区',
      shortName: '公共机房区',
      parentIds: ['area-ct'],
      electricCost: 5.8,
      waterCost: 0.72,
      electricUsage: 6.83,
      waterUsage: 0.16,
      energyKgce: 0.84,
      carbon: 36.7,
      yoyElectric: 0.8,
      yoyWater: -1.1,
    },
  ],
  'area-ff': [
    {
      id: 'ff-logistics',
      name: 'FF楼-货代作业区',
      shortName: '货代作业区',
      parentIds: ['area-ff'],
      electricCost: 22.15,
      waterCost: 1.32,
      electricUsage: 26.06,
      waterUsage: 0.29,
      energyKgce: 3.21,
      carbon: 139.9,
      yoyElectric: -1.4,
      yoyWater: 2.1,
    },
    {
      id: 'ff-customs',
      name: 'FF楼-海关查验区',
      shortName: '海关查验区',
      parentIds: ['area-ff'],
      electricCost: 11.4,
      waterCost: 0.84,
      electricUsage: 13.41,
      waterUsage: 0.19,
      energyKgce: 1.65,
      carbon: 72.0,
      yoyElectric: -2.6,
      yoyWater: 0.8,
    },
    {
      id: 'ff-office',
      name: 'FF楼-办公管理区',
      shortName: '办公管理区',
      parentIds: ['area-ff'],
      electricCost: 8.1,
      waterCost: 0.76,
      electricUsage: 9.53,
      waterUsage: 0.17,
      energyKgce: 1.17,
      carbon: 51.1,
      yoyElectric: -1.9,
      yoyWater: 1.2,
    },
    {
      id: 'ff-public',
      name: 'FF楼-公共区域',
      shortName: '公共区域',
      parentIds: ['area-ff'],
      electricCost: 5.2,
      waterCost: 0.56,
      electricUsage: 6.12,
      waterUsage: 0.12,
      energyKgce: 0.76,
      carbon: 32.9,
      yoyElectric: -0.9,
      yoyWater: 0.6,
    },
  ],
  'area-wharf-yard': [
    {
      id: 'yard-reefer',
      name: '堆场-冷藏箱供电区',
      shortName: '冷藏箱区',
      parentIds: ['area-wharf-yard'],
      electricCost: 21.48,
      waterCost: 0.82,
      electricUsage: 25.27,
      waterUsage: 0.18,
      energyKgce: 3.11,
      carbon: 135.7,
      yoyElectric: 7.8,
      yoyWater: -0.4,
    },
    {
      id: 'yard-crane',
      name: '堆场-装卸照明区',
      shortName: '装卸照明区',
      parentIds: ['area-wharf-yard'],
      electricCost: 10.2,
      waterCost: 1.1,
      electricUsage: 12.0,
      waterUsage: 0.25,
      energyKgce: 1.48,
      carbon: 64.4,
      yoyElectric: 3.9,
      yoyWater: -1.3,
    },
  ],
  'area-wharf-aux': [
    {
      id: 'aux-gate',
      name: '码头-闸口联检区',
      shortName: '闸口联检区',
      parentIds: ['area-wharf-aux'],
      electricCost: 8.35,
      waterCost: 0.68,
      electricUsage: 9.82,
      waterUsage: 0.15,
      energyKgce: 1.21,
      carbon: 52.8,
      yoyElectric: -2.8,
      yoyWater: -3.9,
    },
    {
      id: 'aux-service',
      name: '码头-综合办公配套',
      shortName: '综合办公配套',
      parentIds: ['area-wharf-aux'],
      electricCost: 5.75,
      waterCost: 0.56,
      electricUsage: 6.77,
      waterUsage: 0.13,
      energyKgce: 0.83,
      carbon: 36.3,
      yoyElectric: -3.7,
      yoyWater: -5.1,
    },
  ],
}

// 物流园区租户本月基准用能数据
const tenantRecords: EnergyUnitRecord[] = [
  {
    id: 't-sf-cold',
    name: '顺丰国际空港冷链仓',
    shortName: '顺丰冷链',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 28.45,
    waterCost: 1.62,
    electricUsage: 33.47,
    waterUsage: 0.36,
    energyKgce: 4.12,
    carbon: 179.6,
    yoyElectric: 5.4,
    yoyWater: -1.2,
  },
  {
    id: 't-cainiao',
    name: '菜鸟跨境航空货站',
    shortName: '菜鸟货站',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 23.18,
    waterCost: 1.38,
    electricUsage: 27.27,
    waterUsage: 0.31,
    energyKgce: 3.36,
    carbon: 146.4,
    yoyElectric: 3.2,
    yoyWater: -2.5,
  },
  {
    id: 't-cathay',
    name: '国泰货运空港操作中心',
    shortName: '国泰货运',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 19.62,
    waterCost: 1.12,
    electricUsage: 23.08,
    waterUsage: 0.25,
    energyKgce: 2.84,
    carbon: 123.9,
    yoyElectric: 2.6,
    yoyWater: -1.8,
  },
  {
    id: 't-dhl',
    name: 'DHL 东莞空港快件中心',
    shortName: 'DHL快件',
    parentIds: ['airport-center', 'park-main', 'area-ff'],
    electricCost: 16.95,
    waterCost: 1.08,
    electricUsage: 19.94,
    waterUsage: 0.24,
    energyKgce: 2.46,
    carbon: 107.0,
    yoyElectric: -1.4,
    yoyWater: 1.8,
  },
  {
    id: 't-sinotrans',
    name: '中外运空港分拨中心',
    shortName: '中外运分拨',
    parentIds: ['airport-center', 'park-main', 'area-ff'],
    electricCost: 14.32,
    waterCost: 0.96,
    electricUsage: 16.85,
    waterUsage: 0.21,
    energyKgce: 2.08,
    carbon: 90.4,
    yoyElectric: -2.3,
    yoyWater: 0.9,
  },
  {
    id: 't-cosco',
    name: '中远海运海空联运堆场',
    shortName: '中远海运',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-yard'],
    electricCost: 18.4,
    waterCost: 0.98,
    electricUsage: 21.65,
    waterUsage: 0.22,
    energyKgce: 2.67,
    carbon: 116.2,
    yoyElectric: 7.1,
    yoyWater: -0.6,
  },
  {
    id: 't-kerry',
    name: '嘉里物流空港仓配',
    shortName: '嘉里物流',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 11.85,
    waterCost: 0.84,
    electricUsage: 13.94,
    waterUsage: 0.19,
    energyKgce: 1.72,
    carbon: 74.8,
    yoyElectric: 1.9,
    yoyWater: -2.9,
  },
  {
    id: 't-kuayue',
    name: '跨越速运航空转运部',
    shortName: '跨越速运',
    parentIds: ['airport-center', 'park-main', 'area-ff'],
    electricCost: 9.74,
    waterCost: 0.78,
    electricUsage: 11.46,
    waterUsage: 0.17,
    energyKgce: 1.41,
    carbon: 61.5,
    yoyElectric: -0.8,
    yoyWater: 1.2,
  },
  {
    id: 't-yto',
    name: '圆通国际东莞口岸仓',
    shortName: '圆通国际',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-yard'],
    electricCost: 9.28,
    waterCost: 0.64,
    electricUsage: 10.92,
    waterUsage: 0.14,
    energyKgce: 1.35,
    carbon: 58.6,
    yoyElectric: 4.5,
    yoyWater: -1.4,
  },
  {
    id: 't-jitu',
    name: '极兔跨境集货操作仓',
    shortName: '极兔跨境',
    parentIds: ['airport-center', 'park-main', 'area-ct'],
    electricCost: 6.24,
    waterCost: 0.56,
    electricUsage: 7.34,
    waterUsage: 0.12,
    energyKgce: 0.9,
    carbon: 39.4,
    yoyElectric: 2.1,
    yoyWater: -1.6,
  },
  {
    id: 't-port-service',
    name: '港务综合联检服务部',
    shortName: '港务联检',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-aux'],
    electricCost: 7.45,
    waterCost: 0.68,
    electricUsage: 8.76,
    waterUsage: 0.15,
    energyKgce: 1.08,
    carbon: 47.0,
    yoyElectric: -3.1,
    yoyWater: -4.2,
  },
  {
    id: 't-wharf-ops',
    name: '空港码头运营管理处',
    shortName: '码头运营',
    parentIds: ['airport-center', 'park-wharf', 'area-wharf-aux'],
    electricCost: 4.82,
    waterCost: 0.44,
    electricUsage: 5.67,
    waterUsage: 0.1,
    energyKgce: 0.7,
    carbon: 30.4,
    yoyElectric: -3.5,
    yoyWater: -4.8,
  },
]

const nodePopoverVisible = ref(false)
const nodeSearchKeyword = ref('')
const selectedNodeId = ref('airport-center')
const nodeTreeRef = ref<InstanceType<typeof ElTree> | null>(null)

watch(nodeSearchKeyword, (val) => {
  nodeTreeRef.value?.filter(val)
})

function filterParkNode(value: string, data: ParkTreeNode) {
  if (!value) return true
  return data.label.includes(value.trim())
}

const flatParkNodes = computed(() => {
  const list: ParkTreeNode[] = []
  const walk = (nodes: ParkTreeNode[]) => {
    for (const node of nodes) {
      list.push(node)
      if (node.children) walk(node.children)
    }
  }
  walk(parkTreeData)
  return list
})

const currentNode = computed<ParkTreeNode>(() => {
  return flatParkNodes.value.find((n) => n.id === selectedNodeId.value) ?? parkTreeData[0]
})

function handleNodeSelect(node: ParkTreeNode) {
  selectedNodeId.value = node.id
  nodePopoverVisible.value = false
  costRankPage.value = 1
  energyRankPage.value = 1
  compareQuery.target = 'all'
  appliedCompare.target = 'all'
}

// 获取指定节点下的基准聚合数据（按本月口径）
function getNodeBaseSummary(nodeId: string) {
  const matched = regionRecords.filter((r) => r.parentIds.includes(nodeId))
  const list = matched.length ? matched : regionRecords
  const electricCost = list.reduce((s, r) => s + r.electricCost, 0)
  const waterCost = list.reduce((s, r) => s + r.waterCost, 0)
  const electricUsage = list.reduce((s, r) => s + r.electricUsage, 0)
  const waterUsage = list.reduce((s, r) => s + r.waterUsage, 0)
  const energyKgce = list.reduce((s, r) => s + r.energyKgce, 0)
  const carbon = list.reduce((s, r) => s + r.carbon, 0)
  const yoyElectric =
    electricCost > 0
      ? list.reduce((s, r) => s + r.yoyElectric * r.electricCost, 0) / electricCost
      : 0
  const yoyWater =
    waterCost > 0 ? list.reduce((s, r) => s + r.yoyWater * r.waterCost, 0) / waterCost : 0
  const totalCost = electricCost + waterCost
  const yoyTotal =
    totalCost > 0 ? (yoyElectric * electricCost + yoyWater * waterCost) / totalCost : 0
  return {
    electricCost,
    waterCost,
    totalCost,
    electricUsage,
    waterUsage,
    energyKgce,
    carbon,
    yoyElectric,
    yoyWater,
    yoyTotal,
  }
}

// 当前节点下的区域排名/对比列表
const activeRegionRecords = computed<EnergyUnitRecord[]>(() => {
  if (subZoneRecordsMap[selectedNodeId.value]) {
    return subZoneRecordsMap[selectedNodeId.value]
  }
  const matched = regionRecords.filter((r) => r.parentIds.includes(selectedNodeId.value))
  return matched.length ? matched : regionRecords
})

// 当前节点下的租户排名/对比列表
const activeTenantRecords = computed<EnergyUnitRecord[]>(() => {
  const matched = tenantRecords.filter((t) => t.parentIds.includes(selectedNodeId.value))
  return matched.length ? matched : tenantRecords
})

// ==================== 2. 各卡片独立时间粒度 ====================
const budgetPeriod = ref<PeriodKey>('month')
const monitorPeriod = ref<PeriodKey>('month')
const comparePeriod = ref<PeriodKey>('month')
const carbonPeriod = ref<PeriodKey>('month')

// ==================== 3. 进度分析 + 成本排名 ====================
const budgetData = computed(() => {
  const summary = getNodeBaseSummary(selectedNodeId.value)
  const scale = periodScaleMap[budgetPeriod.value]
  const actual = Number((summary.totalCost * scale).toFixed(2))
  // 按节点占比推算预算定额（全园区月预算 300 万元）
  const rootTotal = getNodeBaseSummary('airport-center').totalCost
  const ratio = rootTotal > 0 ? summary.totalCost / rootTotal : 1
  const monthlyBudget = 300 * ratio
  const target = Number((monthlyBudget * (budgetPeriod.value === 'day' ? 1 / 30 : budgetPeriod.value === 'year' ? 12 : 1)).toFixed(1))
  const percent = target > 0 ? Math.min(100, Number(((actual / target) * 100).toFixed(1))) : 0
  return {
    percent,
    actual: actual.toFixed(2),
    target: target.toFixed(1),
  }
})

const costRankTab = ref<'region' | 'tenant'>('region')
const costRankPage = ref(1)
const rankPageSize = 7

const costRankList = computed<CostRankRow[]>(() => {
  const scale = periodScaleMap[budgetPeriod.value]
  const source = costRankTab.value === 'region' ? activeRegionRecords.value : activeTenantRecords.value
  const total = source.reduce((s, r) => s + (r.electricCost + r.waterCost) * scale, 0)
  return [...source]
    .map((r) => {
      const cost = Number(((r.electricCost + r.waterCost) * scale).toFixed(2))
      return {
        id: r.id,
        name: r.name,
        cost,
        ratio: total > 0 ? Number(((cost / total) * 100).toFixed(1)) : 0,
      }
    })
    .sort((a, b) => b.cost - a.cost)
})

const costRankTotalPages = computed(() => Math.max(1, Math.ceil(costRankList.value.length / rankPageSize)))
const costRankPageRows = computed(() => {
  const start = (costRankPage.value - 1) * rankPageSize
  return costRankList.value.slice(start, start + rankPageSize)
})

function switchCostRankTab(tab: 'region' | 'tenant') {
  costRankTab.value = tab
  costRankPage.value = 1
}

function rankBadgeClass(rank: number) {
  if (rank === 1) return 'is-top1'
  if (rank === 2) return 'is-top2'
  if (rank === 3) return 'is-top3'
  return ''
}

// ==================== 4. 用能实时监控（6 项物流园区水电核心指标，3×2 网格） ====================
const monitorMetrics = computed<MonitorMetric[]>(() => {
  const summary = getNodeBaseSummary(selectedNodeId.value)
  const scale = periodScaleMap[monitorPeriod.value]
  const periodYoyOffset = monitorPeriod.value === 'day' ? -0.6 : monitorPeriod.value === 'year' ? 0.8 : 0

  const totalCost = (summary.totalCost * scale).toFixed(2)
  const electricCost = (summary.electricCost * scale).toFixed(2)
  const waterCost = (summary.waterCost * scale).toFixed(2)
  const electricUsage = (summary.electricUsage * scale).toFixed(2)
  const waterUsage = (summary.waterUsage * scale).toFixed(2)
  const carbon = (summary.carbon * scale).toFixed(1)

  return [
    {
      key: 'totalCost',
      label: '累计能源费',
      value: totalCost,
      unit: '万元',
      yoy: Number((summary.yoyTotal + periodYoyOffset).toFixed(1)),
    },
    {
      key: 'electricCost',
      label: '电费',
      value: electricCost,
      unit: '万元',
      yoy: Number((summary.yoyElectric + periodYoyOffset).toFixed(1)),
    },
    {
      key: 'waterCost',
      label: '水费',
      value: waterCost,
      unit: '万元',
      yoy: Number((summary.yoyWater + periodYoyOffset).toFixed(1)),
    },
    {
      key: 'electricUsage',
      label: '累计用电量',
      value: electricUsage,
      unit: '万kWh',
      yoy: Number((summary.yoyElectric + periodYoyOffset - 0.2).toFixed(1)),
    },
    {
      key: 'waterUsage',
      label: '累计用水量',
      value: waterUsage,
      unit: '万m³',
      yoy: Number((summary.yoyWater + periodYoyOffset - 0.1).toFixed(1)),
    },
    {
      key: 'totalCarbon',
      label: '累计碳排放',
      value: carbon,
      unit: 'tCO₂',
      yoy: Number((summary.yoyElectric + periodYoyOffset - 0.2).toFixed(1)),
    },
  ]
})

// ==================== 5. 用能成本趋势分析（区域 + 水电 + 粒度 + 双轴组合图） ====================
const trendQuery = reactive({
  region: 'all',
  energyType: 'all' as EnergyFilterKey,
  granularity: 'day' as GranularityKey,
  dateRange: ['2026-12-01', '2026-12-16'] as [string, string],
  monthRange: ['2026-01', '2026-12'] as [string, string],
  yearStart: '2024',
  yearEnd: '2026',
})

const appliedTrend = reactive({
  region: 'all',
  energyType: 'all' as EnergyFilterKey,
  granularity: 'day' as GranularityKey,
})

// 2026-12-01 ~ 2026-12-16 物流园区日度水电实测趋势（电费合计 185.03 万元，水费合计 12.46 万元，总计 197.49 万元）
const baselineDaySeries: TrendDatum[] = [
  { label: '2026-12-01', electricCost: 11.69, waterCost: 0.78, totalCost: 12.47, carbon: 73.8 },
  { label: '2026-12-02', electricCost: 12.89, waterCost: 0.84, totalCost: 13.73, carbon: 81.4 },
  { label: '2026-12-03', electricCost: 13.41, waterCost: 0.89, totalCost: 14.3, carbon: 84.7 },
  { label: '2026-12-04', electricCost: 14.63, waterCost: 0.92, totalCost: 15.55, carbon: 92.4 },
  { label: '2026-12-05', electricCost: 10.85, waterCost: 0.71, totalCost: 11.56, carbon: 68.5 },
  { label: '2026-12-06', electricCost: 9.76, waterCost: 0.66, totalCost: 10.42, carbon: 61.6 },
  { label: '2026-12-07', electricCost: 12.38, waterCost: 0.82, totalCost: 13.2, carbon: 78.2 },
  { label: '2026-12-08', electricCost: 13.03, waterCost: 0.86, totalCost: 13.89, carbon: 82.3 },
  { label: '2026-12-09', electricCost: 11.92, waterCost: 0.79, totalCost: 12.71, carbon: 75.3 },
  { label: '2026-12-10', electricCost: 12.45, waterCost: 0.83, totalCost: 13.28, carbon: 78.6 },
  { label: '2026-12-11', electricCost: 13.16, waterCost: 0.88, totalCost: 14.04, carbon: 83.1 },
  { label: '2026-12-12', electricCost: 10.24, waterCost: 0.69, totalCost: 10.93, carbon: 64.7 },
  { label: '2026-12-13', electricCost: 9.52, waterCost: 0.64, totalCost: 10.16, carbon: 60.1 },
  { label: '2026-12-14', electricCost: 10.18, waterCost: 0.72, totalCost: 10.9, carbon: 64.3 },
  { label: '2026-12-15', electricCost: 9.64, waterCost: 0.71, totalCost: 10.35, carbon: 60.9 },
  { label: '2026-12-16', electricCost: 9.28, waterCost: 0.72, totalCost: 10.0, carbon: 58.7 },
]

const monthlyWeights = [0.84, 0.76, 0.89, 0.93, 0.98, 1.08, 1.15, 1.18, 1.06, 0.97, 0.94, 1.0]
const hourlyWeights = [0.42, 0.38, 0.36, 0.45, 0.78, 1.12, 1.28, 1.35, 1.24, 1.16, 0.92, 0.68]

const trendScaleFactor = computed(() => {
  const effectiveRegion = appliedTrend.region !== 'all' ? appliedTrend.region : selectedNodeId.value
  const rootTotal = getNodeBaseSummary('airport-center').totalCost
  const targetTotal = getNodeBaseSummary(effectiveRegion).totalCost
  return rootTotal > 0 ? targetTotal / rootTotal : 1
})

const trendBarLegendLabel = computed(() => {
  if (appliedTrend.energyType === 'electric') return '电费实际值'
  if (appliedTrend.energyType === 'water') return '水费实际值'
  return '当期实际值'
})

const trendSeries = computed<TrendDatum[]>(() => {
  const scale = trendScaleFactor.value
  const round2 = (n: number) => Number((n * scale).toFixed(2))
  const round1 = (n: number) => Number((n * scale).toFixed(1))

  if (appliedTrend.granularity === 'month') {
    return monthlyWeights.map((w, idx) => {
      const m = String(idx + 1).padStart(2, '0')
      const electricCost = round2(185.03 * w)
      const waterCost = round2(12.46 * w)
      return {
        label: `2026-${m}`,
        electricCost,
        waterCost,
        totalCost: Number((electricCost + waterCost).toFixed(2)),
        carbon: round1(1168.6 * w),
      }
    })
  }
  if (appliedTrend.granularity === 'year') {
    const yearMultipliers = [
      { year: '2024', mult: 9.8 },
      { year: '2025', mult: 10.9 },
      { year: '2026', mult: 11.4 },
    ]
    return yearMultipliers.map((item) => {
      const electricCost = round2(185.03 * item.mult)
      const waterCost = round2(12.46 * item.mult)
      return {
        label: item.year,
        electricCost,
        waterCost,
        totalCost: Number((electricCost + waterCost).toFixed(2)),
        carbon: round1(1168.6 * item.mult),
      }
    })
  }
  if (appliedTrend.granularity === 'hour') {
    return hourlyWeights.map((w, idx) => {
      const h = `${String(idx * 2).padStart(2, '0')}:00`
      const electricCost = round2(1.02 * w)
      const waterCost = round2(0.07 * w)
      return {
        label: h,
        electricCost,
        waterCost,
        totalCost: Number((electricCost + waterCost).toFixed(2)),
        carbon: round1(6.4 * w),
      }
    })
  }
  return baselineDaySeries.map((d) => {
    const electricCost = round2(d.electricCost)
    const waterCost = round2(d.waterCost)
    return {
      label: d.label,
      electricCost,
      waterCost,
      totalCost: Number((electricCost + waterCost).toFixed(2)),
      carbon: round1(d.carbon),
    }
  })
})

function applyTrendQuery() {
  appliedTrend.region = trendQuery.region
  appliedTrend.energyType = trendQuery.energyType
  appliedTrend.granularity = trendQuery.granularity
  hoveredBarIndex.value = null
}

function resetTrendQuery() {
  trendQuery.region = 'all'
  trendQuery.energyType = 'all'
  trendQuery.granularity = 'day'
  trendQuery.dateRange = ['2026-12-01', '2026-12-16']
  trendQuery.monthRange = ['2026-01', '2026-12']
  trendQuery.yearStart = '2024'
  trendQuery.yearEnd = '2026'
  appliedTrend.region = 'all'
  appliedTrend.energyType = 'all'
  appliedTrend.granularity = 'day'
  hoveredBarIndex.value = null
}

// SVG 双轴柱线图几何计算
const chartCanvasRef = ref<HTMLElement | null>(null)
const chartW = ref(674)
const chartH = 224
const padLeft = 46
const padRight = 46
const padTop = 18
const padBottom = 28
const plotW = computed(() => Math.max(240, chartW.value - padLeft - padRight))
const plotH = chartH - padTop - padBottom

// 对比图画布宽度
const compareCanvasRef = ref<HTMLElement | null>(null)
const compareW = ref(674)
const compareH = 220
const cPadLeft = 46
const cPadRight = 22
const cPadTop = 20
const cPadBottom = 30
const cPlotW = computed(() => Math.max(240, compareW.value - cPadLeft - cPadRight))
const cPlotH = compareH - cPadTop - cPadBottom

let chartResizeObserver: ResizeObserver | null = null
onMounted(() => {
  const updateWidths = () => {
    if (chartCanvasRef.value) {
      const w = Math.round(chartCanvasRef.value.getBoundingClientRect().width)
      if (w > 200) chartW.value = w
    }
    if (compareCanvasRef.value) {
      const w = Math.round(compareCanvasRef.value.getBoundingClientRect().width)
      if (w > 200) compareW.value = w
    }
  }
  updateWidths()
  if (typeof ResizeObserver !== 'undefined') {
    chartResizeObserver = new ResizeObserver(updateWidths)
    if (chartCanvasRef.value) chartResizeObserver.observe(chartCanvasRef.value)
    if (compareCanvasRef.value) chartResizeObserver.observe(compareCanvasRef.value)
  }
})
onBeforeUnmount(() => {
  chartResizeObserver?.disconnect()
})

const hoveredBarIndex = ref<number | null>(null)

function getNiceAxisMax(rawMax: number) {
  if (rawMax <= 0) return 10
  const exp = Math.pow(10, Math.floor(Math.log10(rawMax)))
  const norm = rawMax / exp
  let step = 1
  if (norm <= 1.2) step = 1.2
  else if (norm <= 1.5) step = 1.5
  else if (norm <= 2) step = 2
  else if (norm <= 2.5) step = 2.5
  else if (norm <= 3) step = 3
  else if (norm <= 4) step = 4
  else if (norm <= 5) step = 5
  else if (norm <= 6) step = 6
  else if (norm <= 8) step = 8
  else step = 10
  return Number((step * exp).toPrecision(4))
}

function formatAxisTick(val: number) {
  if (val === 0) return '0'
  if (val >= 100) return String(Math.round(val))
  if (Number.isInteger(val)) return String(val)
  return val.toFixed(1)
}

const trendDisplayValues = computed(() =>
  trendSeries.value.map((d) => {
    if (appliedTrend.energyType === 'electric') return d.electricCost
    if (appliedTrend.energyType === 'water') return d.waterCost
    return d.totalCost
  }),
)

const leftAxisMax = computed(() => {
  const maxVal = Math.max(0, ...trendDisplayValues.value)
  return getNiceAxisMax(maxVal * 1.15)
})

const rightAxisMax = computed(() => {
  const maxVal = Math.max(0, ...trendSeries.value.map((d) => d.carbon))
  // 适度抬高右轴上限，使碳排放折线与柱顶数值标签错层展示，避免视觉重叠
  return getNiceAxisMax(maxVal * 1.6)
})

const leftTicks = computed(() => {
  const max = leftAxisMax.value
  const steps = 5
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = max - (i * max) / steps
    const y = padTop + (i / steps) * plotH
    return { label: formatAxisTick(value), y }
  })
})

const rightTicks = computed(() => {
  const max = rightAxisMax.value
  const steps = 5
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = max - (i * max) / steps
    const y = padTop + (i / steps) * plotH
    return { label: formatAxisTick(value), y }
  })
})

const chartPoints = computed(() => {
  const items = trendSeries.value
  const count = Math.max(1, items.length)
  const bandW = plotW.value / count
  const barW = Math.min(20, Math.max(10, bandW * 0.44))
  const maxL = leftAxisMax.value || 10
  const maxR = rightAxisMax.value || 10
  const baseY = padTop + plotH

  return items.map((item, idx) => {
    const displayCost = trendDisplayValues.value[idx] ?? item.totalCost
    const bandX = padLeft + idx * bandW
    const cx = bandX + bandW / 2
    const barH = displayCost > 0 ? Math.max(2, (displayCost / maxL) * plotH) : 0
    const barY = baseY - barH
    const barX = cx - barW / 2
    const carbonY = baseY - Math.min(1, item.carbon / maxR) * plotH
    return {
      ...item,
      displayCost,
      bandX,
      bandW,
      cx,
      barX,
      barY,
      barW,
      barH,
      carbonY,
    }
  })
})

const carbonPolyline = computed(() => {
  if (!chartPoints.value.length) return ''
  return chartPoints.value.map((pt) => `${pt.cx.toFixed(1)},${pt.carbonY.toFixed(1)}`).join(' ')
})

function roundedTopBarPath(x: number, y: number, w: number, h: number, r: number) {
  const radius = Math.max(0, Math.min(r, w / 2, h))
  return [
    `M ${x} ${y + h}`,
    `L ${x} ${y + radius}`,
    `Q ${x} ${y} ${x + radius} ${y}`,
    `L ${x + w - radius} ${y}`,
    `Q ${x + w} ${y} ${x + w} ${y + radius}`,
    `L ${x + w} ${y + h}`,
    'Z',
  ].join(' ')
}

function shouldShowXAxisLabel(idx: number, total: number) {
  if (total <= 8) return true
  if (idx === 0 || idx === total - 1) return true
  return idx % 3 === 0
}

function shouldShowBarLabel(idx: number, total: number) {
  if (total <= 12) return true
  return idx % 2 === 0 || idx === total - 1
}

const tooltipPosStyle = computed(() => {
  if (hoveredBarIndex.value === null) return {}
  const pt = chartPoints.value[hoveredBarIndex.value]
  if (!pt) return {}
  const leftPercent = (pt.cx / chartW.value) * 100
  const alignRight = leftPercent > 62
  return {
    left: alignRight ? 'auto' : `calc(${leftPercent.toFixed(2)}% + 12px)`,
    right: alignRight ? `calc(${(100 - leftPercent).toFixed(2)}% + 12px)` : 'auto',
    top: '16px',
  }
})

// ==================== 6. 区域/租户用能对比分析 ====================
const compareMetricMetaMap: Record<CompareMetricKey, { label: string; unit: string }> = {
  totalCost: { label: '综合费用', unit: '万元' },
  electricCost: { label: '电费', unit: '万元' },
  waterCost: { label: '水费', unit: '万元' },
  electricUsage: { label: '用电量', unit: '万kWh' },
  waterUsage: { label: '用水量', unit: '万m³' },
}

const compareQuery = reactive({
  dimension: 'region' as CompareDimensionKey,
  metric: 'totalCost' as CompareMetricKey,
  target: 'all',
})

const appliedCompare = reactive({
  dimension: 'region' as CompareDimensionKey,
  metric: 'totalCost' as CompareMetricKey,
  target: 'all',
})

const compareTargetOptions = computed(() =>
  compareQuery.dimension === 'region' ? activeRegionRecords.value : activeTenantRecords.value,
)

const compareMetricMeta = computed(() => compareMetricMetaMap[appliedCompare.metric])
const hoveredCompareIndex = ref<number | null>(null)

function getRecordMetricValue(rec: EnergyUnitRecord, metric: CompareMetricKey, scale: number) {
  if (metric === 'electricCost') return Number((rec.electricCost * scale).toFixed(2))
  if (metric === 'waterCost') return Number((rec.waterCost * scale).toFixed(2))
  if (metric === 'electricUsage') return Number((rec.electricUsage * scale).toFixed(2))
  if (metric === 'waterUsage') return Number((rec.waterUsage * scale).toFixed(2))
  return Number(((rec.electricCost + rec.waterCost) * scale).toFixed(2))
}

function getRecordMetricYoy(rec: EnergyUnitRecord, metric: CompareMetricKey) {
  if (metric === 'waterCost' || metric === 'waterUsage') return rec.yoyWater
  if (metric === 'electricCost' || metric === 'electricUsage') return rec.yoyElectric
  const total = rec.electricCost + rec.waterCost
  return total > 0 ? (rec.yoyElectric * rec.electricCost + rec.yoyWater * rec.waterCost) / total : 0
}

const compareItems = computed(() => {
  const scale = periodScaleMap[comparePeriod.value]
  const source =
    appliedCompare.dimension === 'region' ? activeRegionRecords.value : activeTenantRecords.value
  const filtered =
    appliedCompare.target !== 'all' ? source.filter((r) => r.id === appliedCompare.target) : source

  return [...filtered]
    .map((r) => {
      const current = getRecordMetricValue(r, appliedCompare.metric, scale)
      const yoy = Number(getRecordMetricYoy(r, appliedCompare.metric).toFixed(1))
      const previous = Number((current / (1 + yoy / 100)).toFixed(2))
      return {
        id: r.id,
        name: r.name,
        shortName: r.shortName,
        current,
        previous,
        yoy,
        electricCost: Number((r.electricCost * scale).toFixed(2)),
        waterCost: Number((r.waterCost * scale).toFixed(2)),
      }
    })
    .sort((a, b) => b.current - a.current)
    .slice(0, 6)
})

const compareAverage = computed(() => {
  if (!compareItems.value.length) return 0
  const sum = compareItems.value.reduce((s, item) => s + item.current, 0)
  return sum / compareItems.value.length
})

const compareAverageText = computed(() => compareAverage.value.toFixed(2))

const compareAxisMax = computed(() => {
  const maxVal = Math.max(
    0,
    ...compareItems.value.flatMap((i) => [i.current, i.previous]),
  )
  return getNiceAxisMax(maxVal * 1.18)
})

const compareTicks = computed(() => {
  const max = compareAxisMax.value
  const steps = 4
  return Array.from({ length: steps + 1 }, (_, i) => {
    const value = max - (i * max) / steps
    const y = cPadTop + (i / steps) * cPlotH
    return { label: formatAxisTick(value), y }
  })
})

const compareAverageY = computed(() => {
  if (!compareItems.value.length || !compareAxisMax.value) return null
  const baseY = cPadTop + cPlotH
  return baseY - (compareAverage.value / compareAxisMax.value) * cPlotH
})

const compareChartPoints = computed(() => {
  const items = compareItems.value
  const count = Math.max(1, items.length)
  const bandW = cPlotW.value / count
  const barW = Math.min(22, Math.max(12, bandW * 0.24))
  const pairGap = 5
  const maxVal = compareAxisMax.value || 10
  const baseY = cPadTop + cPlotH

  return items.map((item, idx) => {
    const bandX = cPadLeft + idx * bandW
    const cx = bandX + bandW / 2
    const curH = item.current > 0 ? Math.max(2, (item.current / maxVal) * cPlotH) : 0
    const prevH = item.previous > 0 ? Math.max(2, (item.previous / maxVal) * cPlotH) : 0
    const curX = cx - barW - pairGap / 2
    const prevX = cx + pairGap / 2
    return {
      ...item,
      currentText: item.current.toFixed(2),
      previousText: item.previous.toFixed(2),
      bandX,
      bandW,
      cx,
      barW,
      curX,
      curY: baseY - curH,
      curH,
      prevX,
      prevY: baseY - prevH,
      prevH,
    }
  })
})

const compareTooltipPosStyle = computed(() => {
  if (hoveredCompareIndex.value === null) return {}
  const pt = compareChartPoints.value[hoveredCompareIndex.value]
  if (!pt) return {}
  const leftPercent = (pt.cx / compareW.value) * 100
  const alignRight = leftPercent > 60
  return {
    left: alignRight ? 'auto' : `calc(${leftPercent.toFixed(2)}% + 12px)`,
    right: alignRight ? `calc(${(100 - leftPercent).toFixed(2)}% + 12px)` : 'auto',
    top: '14px',
  }
})

function applyCompareQuery() {
  appliedCompare.dimension = compareQuery.dimension
  appliedCompare.metric = compareQuery.metric
  appliedCompare.target = compareQuery.target
  hoveredCompareIndex.value = null
}

function resetCompareQuery() {
  compareQuery.dimension = 'region'
  compareQuery.metric = 'totalCost'
  compareQuery.target = 'all'
  appliedCompare.dimension = 'region'
  appliedCompare.metric = 'totalCost'
  appliedCompare.target = 'all'
  hoveredCompareIndex.value = null
}

// ==================== 7. 碳管理进度 + 能耗排名 ====================
const carbonProgress = computed(() => {
  const summary = getNodeBaseSummary(selectedNodeId.value)
  const rootSummary = getNodeBaseSummary('airport-center')
  const nodeShare = rootSummary.carbon > 0 ? summary.carbon / rootSummary.carbon : 1
  const scale = periodScaleMap[carbonPeriod.value]
  const quotaScale = carbonPeriod.value === 'day' ? 1 / 30 : carbonPeriod.value === 'year' ? 12 : 1

  const emissionValue = Number((summary.carbon * scale).toFixed(1))
  const emissionQuota = Number((1800 * nodeShare * quotaScale).toFixed(1))
  const emissionPercent =
    emissionQuota > 0 ? Math.min(100, Number(((emissionValue / emissionQuota) * 100).toFixed(1))) : 0

  const energyValue = Number((summary.energyKgce * scale).toFixed(2))
  const energyQuota = Number((40 * nodeShare * quotaScale).toFixed(1))
  const energyPercent =
    energyQuota > 0 ? Math.min(100, Number(((energyValue / energyQuota) * 100).toFixed(1))) : 0

  return {
    emissionValue,
    emissionQuota,
    emissionPercent,
    energyValue,
    energyQuota,
    energyPercent,
  }
})

const energyRankTab = ref<'region' | 'tenant'>('region')
const energyRankPage = ref(1)

const energyRankList = computed<EnergyRankRow[]>(() => {
  const scale = periodScaleMap[carbonPeriod.value]
  const source = energyRankTab.value === 'region' ? activeRegionRecords.value : activeTenantRecords.value
  return [...source]
    .map((r) => ({
      id: r.id,
      name: r.name,
      quantity: Number((r.energyKgce * scale).toFixed(2)),
    }))
    .sort((a, b) => b.quantity - a.quantity)
})

const energyRankTotalPages = computed(() => Math.max(1, Math.ceil(energyRankList.value.length / rankPageSize)))
const energyRankPageRows = computed(() => {
  const start = (energyRankPage.value - 1) * rankPageSize
  return energyRankList.value.slice(start, start + rankPageSize)
})

function switchEnergyRankTab(tab: 'region' | 'tenant') {
  energyRankTab.value = tab
  energyRankPage.value = 1
}
</script>

<style lang="scss" scoped>
.ew-page {
  min-height: 100%;
  width: 100%;
  padding: 12px 16px 16px;
  background: #edf2fb;
  box-sizing: border-box;
  color: #1d2129;
}

.ew-layout {
  display: flex;
  gap: 12px;
  align-items: stretch;
  min-height: calc(100vh - 76px);
}

// ==================== 通用卡片与头部 ====================
.ew-card {
  background: rgba(255, 255, 255, 0.85);
  border-radius: 8px;
  box-sizing: border-box;
}

.ew-card__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  min-height: 32px;
}

.ew-card__title {
  margin: 0;
  font-size: 14px;
  font-weight: 500;
  color: #1d2129;
  line-height: 20px;
}

// ==================== 本日 / 本月 / 本年 分段器 ====================
.ew-seg {
  display: inline-flex;
  align-items: center;
  width: 138px;
  height: 32px;
  padding: 3px;
  border-radius: 6px;
  background: #f2f3f5;
  box-sizing: border-box;
  flex-shrink: 0;
}

.ew-seg__item {
  flex: 1;
  height: 26px;
  border: none;
  background: transparent;
  color: #86909c;
  font-size: 14px;
  font-weight: 500;
  line-height: 26px;
  text-align: center;
  border-radius: 4px;
  cursor: pointer;
  padding: 0;
  transition: color 0.15s, background-color 0.15s;

  &:hover {
    color: #1975ff;
  }

  &.is-active {
    background: #ffffff;
    color: #1975ff;
    box-shadow: 0 1px 2px rgba(15, 23, 42, 0.06);
  }
}

// ==================== 左侧列（280px） ====================
.ew-left {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.ew-node-card {
  position: relative;
  height: 122px;
  padding: 16px;
  border-radius: 8px;
  overflow: hidden;
  box-sizing: border-box;
  background: linear-gradient(135deg, #dce9ff 0%, #eef5ff 55%, #d6e6ff 100%);
}

.ew-node-card__decor {
  position: absolute;
  right: -24px;
  top: -18px;
  width: 148px;
  height: 148px;
  border-radius: 50%;
  background: radial-gradient(circle, rgba(22, 93, 255, 0.14) 0%, rgba(22, 93, 255, 0.03) 62%, transparent 72%);
  pointer-events: none;

  &::after {
    content: '';
    position: absolute;
    left: -42px;
    top: 44px;
    width: 96px;
    height: 96px;
    border-radius: 22px;
    transform: rotate(24deg);
    background: rgba(255, 255, 255, 0.32);
  }
}

.ew-node-trigger {
  position: relative;
  z-index: 1;
  width: 100%;
  height: 38px;
  padding: 8px 12px;
  border: none;
  border-radius: 6px;
  background: #165dff;
  color: #ffffff;
  font-size: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  cursor: pointer;
  transition: background-color 0.15s;

  &:hover {
    background: #2b6dff;
  }
}

.ew-node-trigger__text {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ew-node-trigger__caret {
  width: 0;
  height: 0;
  border-left: 4px solid transparent;
  border-right: 4px solid transparent;
  border-top: 5px solid #ffffff;
  transition: transform 0.2s;
  flex-shrink: 0;

  &.is-open {
    transform: rotate(180deg);
  }
}

.ew-node-stats {
  position: relative;
  z-index: 1;
  margin-top: 24px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 23px;
}

.ew-node-stats__item {
  flex: 1;
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;

  &:last-child {
    justify-content: flex-end;
  }
}

.ew-node-stats__label {
  color: #4e5969;
}

.ew-node-stats__val {
  color: #165dff;
  font-weight: 500;
}

.ew-node-stats__divider {
  width: 1px;
  height: 20px;
  background: rgba(22, 93, 255, 0.14);
}

// 节点下拉面板内容
.ew-node-panel {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.ew-node-panel__tabs {
  display: flex;
  align-items: center;
}

.ew-node-panel__tab {
  min-width: 112px;
  height: 32px;
  line-height: 30px;
  text-align: center;
  border-radius: 4px;
  border: 1px solid #dcdfe6;
  background: #ffffff;
  color: #165dff;
  font-size: 14px;
  font-weight: 500;
}

.ew-node-panel__tree {
  max-height: 240px;
  overflow-y: auto;

  :deep(.el-tree-node__content) {
    height: 34px;
    border-radius: 4px;
    font-size: 14px;
    color: #1d2129;
  }

  :deep(.el-tree-node.is-current > .el-tree-node__content) {
    background: #eef4ff;
    color: #165dff;
    font-weight: 500;
  }
}

// 左侧下半卡：进度分析 + 成本排名
.ew-left-card {
  margin-top: 12px;
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 740px;
}

.ew-budget-block {
  padding: 16px;
}

.ew-budget-ring {
  margin: 22px 0 18px;
  display: flex;
  justify-content: center;
}

.ew-budget-ring__inner {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}

.ew-budget-ring__pct {
  font-size: 24px;
  font-weight: 500;
  color: #1d2129;
  line-height: 28px;
}

.ew-budget-ring__label {
  margin-top: 6px;
  font-size: 13px;
  color: #4e5969;
}

.ew-budget-summary {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 2px;
  padding: 12px 14px;
  border-radius: 6px;
  border: 1px solid #eef0f5;
  background: #fafcff;
}

.ew-budget-summary__actual {
  font-size: 18px;
  font-weight: 500;
  color: #1d2129;
}

.ew-budget-summary__total {
  font-size: 16px;
  color: #4e5969;
}

.ew-budget-summary__unit {
  font-size: 12px;
  color: #1d2129;

  &.is-muted {
    color: #4e5969;
  }
}

.ew-budget-summary__sep {
  margin: 0 5px;
  color: #86909c;
  font-size: 14px;
}

// ==================== 下划线页签 & 排名列表 ====================
.ew-rank-block {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.ew-underline-tabs {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 0 16px;
  border-bottom: 1px solid #eef0f5;
}

.ew-underline-tabs__item {
  position: relative;
  border: none;
  background: transparent;
  padding: 10px 0 12px;
  font-size: 14px;
  font-weight: 500;
  color: #1d2129;
  cursor: pointer;

  &:hover {
    color: #165dff;
  }

  &.is-active {
    color: #165dff;

    &::after {
      content: '';
      position: absolute;
      left: 0;
      right: 0;
      bottom: 0;
      height: 2px;
      border-radius: 2px;
      background: #165dff;
    }
  }
}

.ew-rank-table {
  flex: 1;
  display: flex;
  flex-direction: column;
  padding: 6px 16px 16px;
}

.ew-rank-table__head,
.ew-rank-table__row {
  display: grid;
  align-items: center;
  gap: 4px;
  font-size: 13px;

  .is-right {
    text-align: right;
  }
}

.ew-rank-table__head--4,
.ew-rank-table__row--4 {
  grid-template-columns: 32px 1fr 66px 42px;
}

.ew-rank-table__head--3,
.ew-rank-table__row--3 {
  grid-template-columns: 36px 1fr 84px;
}

.ew-rank-table__head {
  padding: 10px 2px;
  color: #4e5969;
  font-weight: 400;
}

.ew-rank-table__body {
  display: flex;
  flex-direction: column;
}

.ew-rank-table__row {
  padding: 9px 2px;
  border-bottom: 1px solid #f2f3f5;
  color: #1d2129;
}

.ew-rank-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 20px;
  height: 20px;
  border-radius: 4px;
  background: #f2f3f5;
  color: #4e5969;
  font-size: 12px;
  font-weight: 500;

  &.is-top1 {
    background: #fff3e6;
    color: #f77234;
  }

  &.is-top2 {
    background: #e8f3ff;
    color: #165dff;
  }

  &.is-top3 {
    background: #e8fffb;
    color: #0aa5a1;
  }
}

.ew-rank-name {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ew-rank-num {
  font-variant-numeric: tabular-nums;
  font-weight: 500;
}

.ew-rank-ratio {
  font-variant-numeric: tabular-nums;
  color: #4e5969;
}

.ew-empty {
  flex: 1;
  min-height: 200px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
}

.ew-empty--compare {
  min-height: 230px;
}

.ew-empty__icon {
  width: 84px;
  height: 72px;
}

.ew-empty__text {
  font-size: 13px;
  color: #86909c;
}

.ew-mini-pager {
  margin-top: auto;
  padding-top: 12px;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
}

.ew-mini-pager__btn,
.ew-mini-pager__num {
  width: 28px;
  height: 28px;
  border-radius: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 13px;
  box-sizing: border-box;
}

.ew-mini-pager__btn {
  border: 1px solid #e5e8ef;
  background: #ffffff;
  color: #4e5969;
  cursor: pointer;

  &:disabled {
    color: #c9cdd4;
    cursor: not-allowed;
    background: #ffffff;
  }
}

.ew-mini-pager__num.is-active {
  background: #165dff;
  color: #ffffff;
  font-weight: 500;
}

.ew-mini-pager__total {
  font-size: 12px;
  color: #86909c;
}

// ==================== 右侧主工作区 ====================
.ew-main {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
}

// 用能实时监控（3×2 网格）
.ew-monitor-card {
  padding: 16px;
  container-type: inline-size;
}

.ew-kpi-grid {
  margin-top: 12px;
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 12px;
}

@container (max-width: 680px) {
  .ew-kpi-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
  }
}

.ew-kpi-item {
  height: 78px;
  padding: 14px 16px;
  border-radius: 8px;
  box-sizing: border-box;
  background: radial-gradient(128% 128%, #f7f9fc, #e7eefc);
  display: flex;
  align-items: stretch;
  justify-content: space-between;
  gap: 8px;
}

.ew-kpi-item__left {
  min-width: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.ew-kpi-item__name {
  font-size: 14px;
  color: #4e5969;
  line-height: 20px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ew-kpi-item__value-row {
  display: flex;
  align-items: baseline;
  gap: 4px;
  min-width: 0;
}

.ew-kpi-item__val {
  font-size: 22px;
  font-weight: 500;
  color: #1d2129;
  line-height: 26px;
  font-variant-numeric: tabular-nums;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ew-kpi-item__unit {
  font-size: 12px;
  font-weight: 500;
  color: #4e5969;
  flex-shrink: 0;
}

.ew-kpi-item__right {
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  align-items: flex-end;
}

.ew-kpi-item__yoy-label {
  font-size: 13px;
  color: #4e5969;
  line-height: 20px;
}

.ew-kpi-item__yoy-val {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  font-size: 13px;
  font-weight: 500;
  line-height: 22px;
  font-variant-numeric: tabular-nums;

  &.is-rise {
    color: #f53f3f;
  }

  &.is-fall {
    color: #00b42a;
  }

  &.is-flat {
    color: #86909c;
  }
}

.ew-yoy-arrow {
  width: 9px;
  height: 11px;
}

// ==================== 下半区（中间 + 右侧） ====================
.ew-lower {
  margin-top: 12px;
  flex: 1;
  display: flex;
  gap: 12px;
  align-items: stretch;
  min-width: 0;
}

.ew-center {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.ew-trend-card {
  padding: 16px;
}

.ew-compare-card {
  padding: 16px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

// 复合筛选表单条
.ew-filter-bar {
  margin-top: 10px;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
}

.ew-compound-select {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding-left: 10px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #ffffff;
  box-sizing: border-box;
  min-width: 176px;

  &:focus-within {
    border-color: #165dff;
  }

  &--region {
    min-width: 186px;
  }

  &--energy {
    min-width: 128px;
  }

  &--sm {
    min-width: 162px;
  }

  &--target {
    min-width: 210px;
  }
}

.ew-compound-select__label {
  font-size: 13px;
  color: #4e5969;
  white-space: nowrap;
  padding-right: 10px;
}

.ew-compound-select__input {
  flex: 1;

  :deep(.el-select__wrapper) {
    box-shadow: none !important;
    background: transparent;
    min-height: 30px;
    padding: 0 8px 0 2px;
  }
}

.ew-compound-date {
  display: inline-flex;
  align-items: center;
  height: 32px;
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  background: #ffffff;
  box-sizing: border-box;
  padding: 0 4px;

  &:focus-within {
    border-color: #165dff;
  }
}

.ew-compound-date__gran {
  width: 60px;
  flex-shrink: 0;

  :deep(.el-select__wrapper) {
    box-shadow: none !important;
    background: #f7f8fa;
    border-radius: 3px;
    min-height: 24px;
    padding: 0 6px;
  }
}

.ew-compound-date__picker {
  width: 224px !important;
  box-shadow: none !important;
  background: transparent !important;
  border: none !important;

  &.el-range-editor.el-input__wrapper,
  :deep(.el-range-editor.el-input__wrapper),
  :deep(.el-input__wrapper) {
    box-shadow: none !important;
    background: transparent !important;
    height: 30px;
    padding: 0 6px;
  }
}

.ew-year-range {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 0 6px;
}

.ew-year-range__item {
  width: 92px !important;

  :deep(.el-input__wrapper) {
    box-shadow: none !important;
    background: transparent;
    height: 30px;
    padding: 0 6px;
  }
}

.ew-year-range__sep {
  color: #86909c;
  font-size: 13px;
}

.ew-filter-actions {
  display: inline-flex;
  align-items: center;
  gap: 8px;

  :deep(.el-button--primary.is-plain) {
    color: #165dff;
    background: #ffffff;
    border-color: #165dff;

    &:hover {
      background: #eef4ff;
      color: #165dff;
      border-color: #165dff;
    }
  }
}

// 双轴组合图与对比图
.ew-chart-wrap,
.ew-compare-chart-wrap {
  margin-top: 12px;
  position: relative;
  width: 100%;
}

.ew-chart-legend {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 16px;
  font-size: 12px;
  color: #4e5969;
  margin-bottom: 6px;
}

.ew-chart-legend__item {
  display: inline-flex;
  align-items: center;
  gap: 6px;
}

.ew-chart-legend__dot {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: linear-gradient(180deg, #165dff 0%, #6b96ff 100%);
}

.ew-chart-legend__dot-prev {
  display: inline-block;
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: #b8cdfa;
}

.ew-chart-legend__dash {
  display: inline-block;
  width: 16px;
  height: 0;
  border-top: 2px dashed #0fc6c2;
}

.ew-chart-legend__line-dot {
  position: relative;
  display: inline-block;
  width: 18px;
  height: 2px;
  background: #f77234;

  &::after {
    content: '';
    position: absolute;
    left: 50%;
    top: 50%;
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: #ffffff;
    border: 2px solid #f77234;
    transform: translate(-50%, -50%);
    box-sizing: border-box;
  }
}

.ew-chart-units {
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
  color: #4e5969;
  padding: 0 4px;
  margin-bottom: 2px;
}

.ew-compare-subhint {
  color: #86909c;
}

.ew-chart-canvas {
  position: relative;
  width: 100%;
  height: 224px;
}

.ew-compare-canvas {
  position: relative;
  width: 100%;
  height: 220px;
}

.ew-chart-svg {
  width: 100%;
  height: 100%;
  display: block;
}

.ew-axis-text {
  font-size: 11px;
  fill: #4e5969;
}

.ew-bar-label {
  font-size: 11px;
  fill: #4e5969;
}

.ew-chart-hit {
  cursor: pointer;
}

.ew-chart-tooltip {
  position: absolute;
  z-index: 10;
  min-width: 176px;
  padding: 10px 12px;
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.97);
  border: 1px solid #e5e8ef;
  box-shadow: 0 6px 18px rgba(15, 23, 42, 0.12);
  pointer-events: none;
  font-size: 12px;
  color: #1d2129;
}

.ew-chart-tooltip__title {
  font-weight: 600;
  margin-bottom: 6px;
  color: #1d2129;
}

.ew-chart-tooltip__row {
  display: flex;
  align-items: center;
  gap: 6px;
  line-height: 20px;

  strong {
    margin-left: auto;
    font-weight: 600;
    font-variant-numeric: tabular-nums;
  }
}

.ew-chart-tooltip__divider {
  margin: 6px 0;
  height: 1px;
  background: #f2f3f5;
}

.ew-chart-tooltip__subrow {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  font-size: 11px;
  color: #4e5969;
}

.ew-chart-tooltip__dot-blue {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #366eff;
}

.ew-chart-tooltip__dot-cyan {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #0fc6c2;
}

.ew-chart-tooltip__dot-orange {
  display: inline-block;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: #f77234;
}

.is-rise-text {
  color: #f53f3f;
}

.is-fall-text {
  color: #00b42a;
}

.ew-compare-body {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
}

// ==================== 右侧列（280px）：碳管理进度 + 能耗排名 ====================
.ew-right {
  width: 280px;
  flex-shrink: 0;
  display: flex;
  flex-direction: column;
}

.ew-right-card {
  flex: 1;
  display: flex;
  flex-direction: column;
}

.ew-carbon-block {
  padding: 16px 16px 10px;
}

.ew-carbon-item {
  margin-top: 16px;

  :deep(.el-progress-bar__outer) {
    background-color: #ebeef5;
  }
}

.ew-carbon-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  margin-bottom: 8px;
  font-size: 12px;
  color: #1d2129;
}

.ew-carbon-item__label {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.ew-carbon-item__pct {
  color: #1d2129;
  font-weight: 500;
  flex-shrink: 0;
}

// ==================== 响应式适配 ====================
@media (max-width: 1180px) {
  .ew-layout {
    flex-direction: column;
  }

  .ew-left,
  .ew-right {
    width: 100%;
  }

  .ew-lower {
    flex-direction: column;
  }
}
</style>
