import { useEffect, useMemo, useRef, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import PropTypes from 'prop-types';
import { formatDate, formatNumber } from '../../formatters';
import { timeRangeButtons } from './converterConstants';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

const COMPARE_COLORS = [
  '#0072B2',
  '#E69F00',
  '#009E73',
  '#D55E00',
  '#CC79A7',
  '#56B4E9',
  '#F0E442',
  '#000000',
];

const mergePointsWithCurrentRate = (chartPoints, rateData) => {
  const rate = rateData?.rate ?? null;

  if (!rateData?.date || rate === null || chartPoints.length === 0) {
    return chartPoints;
  }

  const currentPoint = { date: rateData.date, rate };
  const lastPoint = chartPoints[chartPoints.length - 1];

  if (lastPoint.date === currentPoint.date) {
    return [...chartPoints.slice(0, -1), currentPoint];
  }

  if (lastPoint.date < currentPoint.date) {
    return [...chartPoints, currentPoint];
  }

  return chartPoints;
};

const formatSignedPercentage = (value) => {
  if (!Number.isFinite(value) || value === 0) return `${formatNumber(0)}%`;

  return `${value > 0 ? '+' : '-'}${formatNumber(Math.abs(value))}%`;
};

const buildCompareModel = (compareRows, isLightMode) => {
  const preparedRows = compareRows
    .map((row) => ({
      ...row,
      points: mergePointsWithCurrentRate(row.points, row.rateData),
    }))
    .filter((row) => row.points.length > 0 && row.points[0].rate !== 0);

  const dateSets = preparedRows.map((row) => new Set(row.points.map((point) => point.date)));
  const labels = (preparedRows[0]?.points || [])
    .map((point) => point.date)
    .filter((date) => dateSets.every((dates) => dates.has(date)))
    .sort();
  const firstDate = labels[0];

  const compareColors = [...COMPARE_COLORS.slice(0, -1), isLightMode ? '#000000' : '#FFFFFF'];
  const datasets = preparedRows.map((row, index) => {
    const ratesByDate = new Map(row.points.map((point) => [point.date, point.rate]));
    const firstRate = firstDate ? ratesByDate.get(firstDate) : 0;
    const normalizedByDate = new Map(row.points.map((point) => [
      point.date,
      firstRate ? ((point.rate - firstRate) / firstRate) * 100 : 0,
    ]));
    const data = labels.map((date) => normalizedByDate.get(date) ?? null);
    const visibleValues = data.filter((value) => value !== null);
    const color = compareColors[index % compareColors.length];

    return {
      rowId: row.id,
      currency: row.currency,
      label: row.currency,
      data,
      finalChange: visibleValues.length > 0 ? visibleValues[visibleValues.length - 1] : 0,
      borderColor: color,
      backgroundColor: color,
      pointBackgroundColor: color,
      pointBorderColor: color,
      borderWidth: 2,
      pointRadius: 0,
      pointHoverRadius: 4,
      fill: false,
      spanGaps: true,
      tension: 0.35,
    };
  });

  return { labels, datasets };
};

const ExchangeRateChart = ({
  fromCurrency,
  toCurrency,
  rateData,
  chartPoints,
  isChartLoading,
  chartError,
  selectedTimeRange,
  onTimeRangeChange,
  isLightMode,
  targetCount,
  isCompareEnabled,
  onCompareChange,
  compareRows,
}) => {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [chartInstance, setChartInstance] = useState(null);
  const [chartWidth, setChartWidth] = useState(0);
  const chartContainerRef = useRef(null);

  const rate = rateData?.rate ?? null;
  const isCompareActive = isCompareEnabled && targetCount > 1;

  const displayChartPoints = useMemo(() => (
    mergePointsWithCurrentRate(chartPoints, rateData)
  ), [chartPoints, rateData]);

  const percentageChange = useMemo(() => {
    if (chartPoints.length === 0 || rate === null) return 0;

    const initialRate = chartPoints[0].rate;

    if (!initialRate) return 0;

    const change = ((rate - initialRate) / initialRate) * 100;
    return Number.isFinite(change) ? change : 0;
  }, [chartPoints, rate]);

  const formattedPercentageChange = percentageChange === 0
    ? formatNumber(0)
    : `${percentageChange > 0 ? '+' : '-'}${formatNumber(Math.abs(percentageChange))}`;

  const singleChartData = {
    labels: displayChartPoints.map((point) => point.date),
    datasets: [
      {
        label: `Exchange Rate: ${fromCurrency} to ${toCurrency} Chart`,
        data: displayChartPoints.map((point) => point.rate),
        borderColor: '#3367d6',
        backgroundColor: 'rgba(51, 103, 214, 0.2)',
        hoverBackgroundColor: 'rgba(51, 103, 214, 0.1)',
        hoverRadius: 13,
        fill: true,
        tension: 0.5,
      },
    ],
  };

  const compareModel = useMemo(() => (
    isCompareActive ? buildCompareModel(compareRows, isLightMode) : { labels: [], datasets: [] }
  ), [isCompareActive, compareRows, isLightMode]);

  const compareHasData = compareModel.datasets.length > 0;
  const compareIsLoading = isCompareActive && !compareHasData && compareRows.some((row) => row.isSeriesLoading);
  const compareError = isCompareActive && !compareHasData
    ? compareRows.find((row) => row.seriesError)?.seriesError || ''
    : '';
  const activeChartData = isCompareActive
    ? { labels: compareModel.labels, datasets: compareModel.datasets }
    : singleChartData;

  const maxChartTicks = chartWidth ? Math.max(2, Math.floor(chartWidth / 88)) : 4;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    ...(isCompareActive ? { animation: false } : {}),
    ...(isCompareActive ? {
      interaction: {
        mode: 'index',
        intersect: false,
      },
    } : {}),
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        ...(isCompareActive ? {
          mode: 'index',
          intersect: false,
        } : {}),
        callbacks: {
          title: (items) => (items[0]?.label ? formatDate(items[0].label) : ''),
          label: (context) => (
            isCompareActive
              ? `${context.dataset.currency}: ${formatSignedPercentage(context.parsed.y)}`
              : formatNumber(context.parsed.y)
          ),
        },
      },
    },
    scales: {
      x: {
        afterBuildTicks(axis) {
          const lastTick = axis.ticks[axis.ticks.length - 1];
          if (lastTick) {
            lastTick.major = true;
          }
        },
        ticks: {
          autoSkip: true,
          major: {
            enabled: true,
          },
          maxRotation: 0,
          maxTicksLimit: maxChartTicks,
          callback(value) {
            return formatDate(this.getLabelForValue(value));
          },
        },
      },
      y: {
        ticks: {
          callback: (value) => (
            isCompareActive ? `${formatNumber(value)}%` : formatNumber(value)
          ),
        },
      },
    },
  }

  const handleTimeRangeChange = (range) => {
    onTimeRangeChange(range);
  };

  useEffect(() => {
    const chartContainer = chartContainerRef.current;
    if (!chartContainer) return undefined;

    const updateChartWidth = () => {
      setChartWidth(chartContainer.getBoundingClientRect().width);
    };

    updateChartWidth();

    if (typeof ResizeObserver === 'undefined') {
      window.addEventListener('resize', updateChartWidth);
      return () => window.removeEventListener('resize', updateChartWidth);
    }

    const resizeObserver = new ResizeObserver(updateChartWidth);
    resizeObserver.observe(chartContainer);
    return () => resizeObserver.disconnect();
  }, []);

  useEffect(() => {
    const handleResize = () => {
      setWindowWidth(window.innerWidth);
    };

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  useEffect(() => {
    const handleChartResize = () => {
      if (chartInstance) {
        chartInstance.resize();
      }
    };

    window.addEventListener('resize', handleChartResize);
    handleChartResize();

    return () => {
      window.removeEventListener('resize', handleChartResize);
    };
  }, [isLightMode, windowWidth, chartInstance]);

  const isActiveChartLoading = isCompareActive ? compareIsLoading : isChartLoading;
  const activeChartError = isCompareActive ? compareError : chartError;
  const firstCompareDate = compareModel.labels[0] || '';
  const compareFirstValues = compareModel.datasets.map((dataset) => (
    `${dataset.currency} ${formatSignedPercentage(dataset.data[0] ?? 0)}`
  )).join(', ');
  const compareAriaLabel = firstCompareDate
    ? `Comparison chart. On ${formatDate(firstCompareDate)}, first values are ${compareFirstValues}.`
    : 'Comparison chart';

  return (
    <>
      {/* Time Range Selector */}
      <div className='chart-timetable'>
        <div className="time-range-buttons">
          {timeRangeButtons.map((button) => (
            <button
              type="button"
              key={button.value}
              className={`time-range-button ${selectedTimeRange === button.value ? 'active' : ''}`}
              onClick={() => handleTimeRangeChange(button.value)}
            >
              {button.label}
            </button>
          ))}
        </div>
      </div>

      {/* Line Chart to visualize historical exchange rates */}
      <div className="chart-container">
        <div className="chart-title">
          <h2 className="chart-title">
            Exchange Rate Chart
            {!isCompareActive && !isChartLoading && !chartError && displayChartPoints.length > 1 && (
              <span className={`percentage-change ${percentageChange < 0 ? 'decrease' : percentageChange > 0 ? 'increase' : 'neutral'}`}> ({formattedPercentageChange}%)</span>
            )}
          </h2>
          {targetCount > 1 && (
            <button
              type="button"
              className={`time-range-button compare-toggle ${isCompareActive ? 'active' : ''}`}
              aria-pressed={isCompareActive}
              onClick={() => onCompareChange(!isCompareActive)}
            >
              Compare
            </button>
          )}
          {isCompareActive && compareHasData && (
            <div className="compare-legend" aria-label="Comparison legend">
              {compareModel.datasets.map((dataset) => (
                <div className="compare-legend-item" key={dataset.rowId}>
                  <span className="compare-legend-swatch" style={{ backgroundColor: dataset.borderColor }} aria-hidden="true" />
                  <span className="compare-legend-code">{dataset.currency}</span>
                  <span className="compare-legend-value">{formatSignedPercentage(dataset.finalChange)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="chart" ref={chartContainerRef}>
          {isActiveChartLoading ? (
            <p className="chart-status">Loading chart...</p>
          ) : activeChartError ? (
            <p className="chart-status" role="alert">Unable to load chart: {activeChartError}</p>
          ) : (
            <Line
              data={activeChartData}
              options={chartOptions}
              ref={(chart) => setChartInstance(chart)}
              aria-label={isCompareActive ? compareAriaLabel : `Exchange rate chart from ${fromCurrency} to ${toCurrency}`}
            />
          )}
        </div>
      </div>
    </>
  );
};

ExchangeRateChart.propTypes = {
  fromCurrency: PropTypes.string.isRequired,
  toCurrency: PropTypes.string.isRequired,
  rateData: PropTypes.shape({
    date: PropTypes.string,
    rate: PropTypes.number,
  }),
  chartPoints: PropTypes.arrayOf(PropTypes.shape({
    date: PropTypes.string.isRequired,
    rate: PropTypes.number.isRequired,
  })).isRequired,
  isChartLoading: PropTypes.bool.isRequired,
  chartError: PropTypes.string.isRequired,
  selectedTimeRange: PropTypes.string.isRequired,
  onTimeRangeChange: PropTypes.func.isRequired,
  isLightMode: PropTypes.bool.isRequired,
  targetCount: PropTypes.number.isRequired,
  isCompareEnabled: PropTypes.bool.isRequired,
  onCompareChange: PropTypes.func.isRequired,
  compareRows: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.number.isRequired,
    currency: PropTypes.string.isRequired,
    points: PropTypes.arrayOf(PropTypes.shape({
      date: PropTypes.string.isRequired,
      rate: PropTypes.number.isRequired,
    })).isRequired,
    rateData: PropTypes.shape({
      date: PropTypes.string,
      rate: PropTypes.number,
    }),
    isSeriesLoading: PropTypes.bool.isRequired,
    seriesError: PropTypes.string.isRequired,
  })).isRequired,
};

export default ExchangeRateChart;
