
import React, { useEffect, useState } from "react";
import {
  analyticsApi,
  productApi,
  inventoryApi,
  purchaseOrderApi,
} from "../services/api";

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  AreaChart,
  Area,
  ReferenceLine,
} from "recharts";

import "./Analytics.css";

// Handles both Axios responses and direct API data
const getData = (response) => response?.data ?? response;

const downloadCSV = (filename, headers, rows) => {
  const escapeCSV = (value) =>
    `"${String(value ?? "").replace(/"/g, '""')}"`;

  const csvContent = [
    headers.map(escapeCSV).join(","),
    ...rows.map((row) => row.map(escapeCSV).join(",")),
  ].join("\n");

  const blob = new Blob(["\uFEFF" + csvContent], {
    type: "text/csv;charset=utf-8;",
  });

  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = filename;
  link.click();

  URL.revokeObjectURL(url);
};

export default function Analytics() {
  const [revenue, setRevenue] = useState(0);
  const [bestSelling, setBestSelling] = useState([]);
  const [dailySales, setDailySales] = useState([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [products, setProducts] = useState([]);
  const [selectedProduct, setSelectedProduct] = useState("");

  const [forecastDays, setForecastDays] = useState(30);
  const [planningDays, setPlanningDays] = useState(7);

  const [forecast, setForecast] = useState(null);
  const [restock, setRestock] = useState(null);
  const [forecastLoading, setForecastLoading] = useState(false);

  const [productSales, setProductSales] = useState([]);
  const [exporting, setExporting] = useState("");

  // Fetch main analytics
  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        setLoading(true);
        setError(null);

        const [revenueRes, bestSellingRes, dailySalesRes] =
          await Promise.all([
            analyticsApi.getTotalRevenue(),
            analyticsApi.getBestSellingProducts(),
            analyticsApi.getDailySales(),
          ]);

        const revenueData = getData(revenueRes);
        const bestSellingData = getData(bestSellingRes);
        const dailySalesData = getData(dailySalesRes);

        console.log("Revenue data:", revenueData);
        console.log("Best selling data:", bestSellingData);
        console.log("Daily sales data:", dailySalesData);

        setRevenue(
          typeof revenueData === "number"
            ? revenueData
            : revenueData?.totalRevenue ?? revenueData?.total_revenue ?? 0
        );

        setBestSelling(
          Array.isArray(bestSellingData) ? bestSellingData : []
        );

        setDailySales(
          Array.isArray(dailySalesData)
            ? dailySalesData.map((item) => ({
                date: item[0],
                quantity: item[1],
              }))
            : []
        );
      } catch (err) {
        console.error("Analytics error:", err);
        setError("Failed to load analytics data. Check the console for details.");
      } finally {
        setLoading(false);
      }
    };

    fetchAnalytics();
  }, []);

  // Fetch products
  useEffect(() => {
    const fetchProducts = async () => {
      try {
        const response = await productApi.getAll();
        const productData = getData(response);

        console.log("Products data:", productData);

        const validProducts = Array.isArray(productData)
          ? productData
          : [];

        setProducts(validProducts);

        if (validProducts.length > 0) {
          setSelectedProduct(
            String(validProducts[0].product_id)
          );
        }
      } catch (err) {
        console.error("Error fetching products:", err);
      }
    };

    fetchProducts();
  }, []);

  // Fetch forecast and restock
  useEffect(() => {
    if (!selectedProduct) return;

    const fetchForecast = async () => {
      try {
        setForecastLoading(true);

         const [forecastRes, restockRes] = await Promise.all([
  analyticsApi.getForecast(selectedProduct, forecastDays),
  analyticsApi.getRestockSuggestion(
    selectedProduct,
    forecastDays,
    planningDays
  ),
]);

        setForecast(getData(forecastRes));
        setRestock(getData(restockRes));
      } catch (err) {
        console.error("Forecast error:", err);
        setForecast(null);
        setRestock(null);
      } finally {
        setForecastLoading(false);
      }
    };

    fetchForecast();
  }, [selectedProduct, forecastDays, planningDays]);

  // Fetch selected product's historical sales
  useEffect(() => {
    if (!selectedProduct) return;

    const fetchProductSales = async () => {
      try {
        const response =
          await analyticsApi.getProductDailySales(selectedProduct);

        const salesData = getData(response);

        setProductSales(
          Array.isArray(salesData)
            ? salesData.map((item) => ({
                date: item[0],
                quantity: item[1],
              }))
            : []
        );
      } catch (err) {
        console.error("Product sales error:", err);
        setProductSales([]);
      }
    };

    fetchProductSales();
  }, [selectedProduct]);

  // Export sales report
  const exportSalesReport = async () => {
    try {
      setExporting("sales");

      const response = await analyticsApi.getDailySales();
      const data = getData(response);

      const rows = (Array.isArray(data) ? data : []).map((item) => [
        item[0],
        item[1],
      ]);

      downloadCSV(
        "NexStock_Sales_Report.csv",
        ["Date", "Units Sold"],
        rows
      );
    } catch (err) {
      console.error(err);
      alert("Failed to export sales report.");
    } finally {
      setExporting("");
    }
  };

  // Export inventory report
  const exportInventoryReport = async () => {
    try {
      setExporting("inventory");

      const [productsRes, inventoryRes] = await Promise.all([
        productApi.getAll(),
        inventoryApi.getAll(),
      ]);

      const productData = getData(productsRes);
      const inventoryData = getData(inventoryRes);

      const validProducts = Array.isArray(productData)
        ? productData
        : [];

      const validInventory = Array.isArray(inventoryData)
        ? inventoryData
        : [];

      const inventoryMap = {};

      validInventory.forEach((item) => {
        const productId = item.product?.product_id;

        if (productId != null) {
          inventoryMap[productId] = item.quantity;
        }
      });

      const rows = validProducts.map((product) => {
        const stock = inventoryMap[product.product_id] ?? 0;
        const minimumStock = product.minimum_stock ?? 0;

        let status = "IN STOCK";

        if (stock === 0) {
          status = "OUT OF STOCK";
        } else if (stock <= minimumStock) {
          status = "LOW STOCK";
        }

        return [
          product.product_id,
          product.product_name,
          product.sku,
          stock,
          minimumStock,
          status,
        ];
      });

      downloadCSV(
        "NexStock_Inventory_Report.csv",
        [
          "Product ID",
          "Product Name",
          "SKU",
          "Current Stock",
          "Minimum Stock",
          "Stock Status",
        ],
        rows
      );
    } catch (err) {
      console.error(err);
      alert("Failed to export inventory report.");
    } finally {
      setExporting("");
    }
  };

  // Export purchase report
  const exportPurchaseReport = async () => {
    try {
      setExporting("purchases");

      const response = await purchaseOrderApi.getAll();
      const orders = getData(response);

      const rows = (Array.isArray(orders) ? orders : []).map((order) => [
        order.purchase_order_id,
        order.supplier?.supplier_name,
        order.order_date,
        order.expected_date,
        order.status,
        order.total_amount,
      ]);

      downloadCSV(
        "NexStock_Purchase_Report.csv",
        [
          "Order ID",
          "Supplier",
          "Order Date",
          "Expected Date",
          "Status",
          "Total Amount",
        ],
        rows
      );
    } catch (err) {
      console.error(err);
      alert("Failed to export purchase report.");
    } finally {
      setExporting("");
    }
  };

  if (loading) {
    return <div className="loading">Loading analytics...</div>;
  }

  if (error) {
    return <div className="error-message">{error}</div>;
  }

  const dailyUnitsSold = dailySales.reduce(
    (total, item) => total + Number(item.quantity || 0),
    0
  );

  const predictedDemand = Number(
    forecast?.averageDailyDemand ??
    forecast?.dailyDemand ??
    0
  );

  return (
    <div className="analytics-page">
      <h1>Sales Analytics</h1>
      <p>Track sales performance and forecast future product demand.</p>

      {/* Download Reports */}
      <div className="export-section">
        <h2>Download Reports</h2>

        <div className="export-buttons">
          <button
            onClick={exportSalesReport}
            disabled={!!exporting}
          >
            {exporting === "sales"
              ? "Exporting..."
              : "Export Sales CSV"}
          </button>

          <button
            onClick={exportInventoryReport}
            disabled={!!exporting}
          >
            {exporting === "inventory"
              ? "Exporting..."
              : "Export Inventory CSV"}
          </button>

          <button
            onClick={exportPurchaseReport}
            disabled={!!exporting}
          >
            {exporting === "purchases"
              ? "Exporting..."
              : "Export Purchases CSV"}
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="analytics-cards">
        <div className="analytics-card">
          <h3>Total Revenue</h3>
          <h2>₹{Number(revenue || 0).toFixed(2)}</h2>
        </div>

        <div className="analytics-card">
          <h3>Products Sold</h3>
          <h2>{dailyUnitsSold}</h2>
        </div>

        <div className="analytics-card">
          <h3>Best Selling Product</h3>
          <h2>
            {bestSelling.length > 0
              ? bestSelling[0].productName
              : "No Data"}
          </h2>
        </div>
      </div>

      {/* Daily Sales Trend */}
      <div className="chart-card">
        <h2>Daily Sales Trend</h2>

        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={dailySales}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />

            <Line
              type="monotone"
              dataKey="quantity"
              stroke="#D97736"
              strokeWidth={3}
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Best Selling Products */}
      <div className="chart-card">
        <h2>Best Selling Products</h2>

        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={bestSelling}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="productName" />
            <YAxis />
            <Tooltip />

            <Bar
              dataKey="quantitySold"
              fill="#D97736"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Demand Forecast and Restock */}
      <div className="forecast-section">
        <h2>Demand Forecast & Restock Planning</h2>

        <div className="forecast-controls">
          <div>
            <label>Select Product</label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
            >
              {products.map((product) => (
                <option
                  key={product.product_id}
                  value={product.product_id}
                >
                  {product.product_name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Forecast Period</label>
            <select
              value={forecastDays}
              onChange={(e) =>
                setForecastDays(Number(e.target.value))
              }
            >
              <option value={7}>7 Days</option>
              <option value={15}>15 Days</option>
              <option value={30}>30 Days</option>
            </select>
          </div>

          <div>
            <label>Planning Period</label>
            <select
              value={planningDays}
              onChange={(e) =>
                setPlanningDays(Number(e.target.value))
              }
            >
              <option value={7}>7 Days</option>
              <option value={15}>15 Days</option>
              <option value={30}>30 Days</option>
            </select>
          </div>
        </div>

        {forecastLoading ? (
          <p>Calculating forecast...</p>
        ) : forecast && restock ? (
          <>
            <div className="forecast-cards">
              <div className="analytics-card">
                <h3>Predicted Daily Demand</h3>
                <h2>{predictedDemand.toFixed(2)}</h2>
                <p>Units per day</p>
              </div>

              <div className="analytics-card">
                <h3>Current Stock</h3>
                <h2>{restock.currentStock}</h2>
                <p>Available units</p>
              </div>

              <div className="analytics-card">
                <h3>Expected Demand</h3>
                <h2>{restock.expectedDemand}</h2>
                <p>Next {planningDays} days</p>
              </div>

              <div className="analytics-card">
                <h3>Recommended Restock</h3>
                <h2>{restock.recommendedRestock}</h2>
                <p>Units to purchase</p>
              </div>
            </div>

            {/* Product Demand Analysis */}
            <div className="chart-card">
              <h2>Product Demand Analysis</h2>

              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={productSales}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />

                  <Area
                    type="monotone"
                    dataKey="quantity"
                    stroke="#D97736"
                    fill="#F4C7A1"
                    strokeWidth={2}
                    name="Historical Sales"
                  />

                  <ReferenceLine
                    y={predictedDemand}
                    stroke="#2E8B57"
                    strokeDasharray="5 5"
                    label="Forecast Daily Demand"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <p>No forecast data available for this product.</p>
        )}
      </div>
    </div>
  );
}
