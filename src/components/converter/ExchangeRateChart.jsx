import { useEffect, useMemo, useRef, useState } from 'react';
import { Line } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler } from 'chart.js';
import PropTypes from 'prop-types';
import { formatDate, formatNumber } from '../../formatters';
import { timeRangeButtons } from './converterConstants';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, Filler);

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
}) => {
  const [windowWidth, setWindowWidth] = useState(window.innerWidth);
  const [chartInstance, setChartInstance] = useState(null);
  const [chartWidth, setChartWidth] = useState(0);
  const chartContainerRef = useRef(null);

  const rate = rateData?.rate ?? null;

  const displayChartPoints = useMemo(() => {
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
  }, [chartPoints, rateData, rate]);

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

  const chartData = {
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

  const maxChartTicks = chartWidth ? Math.max(2, Math.floor(chartWidth / 88)) : 4;

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        callbacks: {
          title: (items) => (items[0]?.label ? formatDate(items[0].label) : ''),
          label: (context) => formatNumber(context.parsed.y),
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
          callback: (value) => formatNumber(value),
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
            {!isChartLoading && !chartError && displayChartPoints.length > 1 && (
              <span className={`percentage-change ${percentageChange < 0 ? 'decrease' : percentageChange > 0 ? 'increase' : 'neutral'}`}> ({formattedPercentageChange}%)</span>
            )}
          </h2>

          </div>
          <div className="chart" ref={chartContainerRef}>
            {isChartLoading ? (
              <p className="chart-status">Loading chart...</p>
            ) : chartError ? (
              <p className="chart-status" role="alert">Unable to load chart: {chartError}</p>
            ) : (
              <Line
                data={chartData}
                options={chartOptions}
                ref={(chart) => setChartInstance(chart)}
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
};

export default ExchangeRateChart;
