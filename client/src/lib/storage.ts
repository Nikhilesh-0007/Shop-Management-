import type { CreateOrderInput, OrderItem } from "@shared/schema";

export interface StoredOrder {
  id: number;
  customerId: number;
  customerName: string;
  phoneNumber: string;
  orderDate: string;
  totalAmount: number;
  createdAt: string;
  items: OrderItem[];
}

export interface StoredCustomer {
  id: number;
  name: string;
  phone: string;
  createdAt: string;
  orderCount?: number;
  orders?: StoredOrder[];
}

const CUSTOMERS_KEY = "shop_customers";
const ORDERS_KEY = "shop_orders";

function getStoredJson<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return defaultValue;
    return JSON.parse(raw) as T;
  } catch (err) {
    console.error(`Error reading ${key} from localStorage:`, err);
    return defaultValue;
  }
}

function setStoredJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.error(`Error writing ${key} to localStorage:`, err);
  }
}

export const storage = {
  getCustomers(): StoredCustomer[] {
    const customers = getStoredJson<StoredCustomer[]>(CUSTOMERS_KEY, []);
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);

    return customers.map((c) => {
      const customerOrders = orders.filter((o) => o.customerId === c.id);
      return {
        ...c,
        orderCount: customerOrders.length,
        orders: customerOrders,
      };
    });
  },

  getCustomerById(id: number): StoredCustomer | undefined {
    const customers = this.getCustomers();
    return customers.find((c) => c.id === id);
  },

  getOrdersByCustomerId(customerId: number): StoredOrder[] {
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
    return orders.filter((o) => o.customerId === customerId);
  },

  getAllOrders(): StoredOrder[] {
    return getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
  },

  getOrderById(id: number): StoredOrder | undefined {
    const orders = this.getAllOrders();
    return orders.find((o) => o.id === id);
  },

  createOrder(data: CreateOrderInput): { customer: StoredCustomer; order: StoredOrder } {
    const customers = getStoredJson<StoredCustomer[]>(CUSTOMERS_KEY, []);
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);

    const phoneTrimmed = data.phoneNumber.trim();
    const nameTrimmed = data.customerName.trim();

    let customer = customers.find(
      (c) => c.phone.trim().toLowerCase() === phoneTrimmed.toLowerCase()
    );

    if (!customer) {
      const nextCustomerId =
        customers.length > 0 ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
      customer = {
        id: nextCustomerId,
        name: nameTrimmed,
        phone: phoneTrimmed,
        createdAt: new Date().toISOString(),
      };
      customers.push(customer);
    } else if (nameTrimmed && customer.name !== nameTrimmed) {
      customer.name = nameTrimmed;
    }
    setStoredJson(CUSTOMERS_KEY, customers);

    const nextOrderId =
      orders.length > 0 ? Math.max(...orders.map((o) => o.id)) + 1 : 1001;

    const totalAmount = data.items.reduce((sum, item) => {
      const q = Number(item.quantity) || 0;
      const p = Number(item.price) || 0;
      return sum + q * p;
    }, 0);

    const newOrder: StoredOrder = {
      id: nextOrderId,
      customerId: customer.id,
      customerName: customer.name,
      phoneNumber: customer.phone,
      orderDate: data.orderDate,
      totalAmount,
      createdAt: new Date().toISOString(),
      items: data.items,
    };

    orders.unshift(newOrder);
    setStoredJson(ORDERS_KEY, orders);

    return { customer, order: newOrder };
  },

  updateOrder(
    orderId: number,
    update: { orderDate?: string; items: OrderItem[] }
  ): StoredOrder {
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
    const index = orders.findIndex((o) => o.id === orderId);
    if (index === -1) throw new Error(`Order #${orderId} not found`);

    const order = orders[index];
    if (update.orderDate) order.orderDate = update.orderDate;
    if (update.items) {
      order.items = update.items;
      order.totalAmount = update.items.reduce((sum, item) => {
        const q = Number(item.quantity) || 0;
        const p = Number(item.price) || 0;
        return sum + q * p;
      }, 0);
    }

    orders[index] = order;
    setStoredJson(ORDERS_KEY, orders);
    return order;
  },

  deleteOrder(orderId: number): void {
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
    const filtered = orders.filter((o) => o.id !== orderId);
    setStoredJson(ORDERS_KEY, filtered);
  },

  updateCustomer(customerId: number, name: string, phone: string): StoredCustomer {
    const customers = getStoredJson<StoredCustomer[]>(CUSTOMERS_KEY, []);
    const index = customers.findIndex((c) => c.id === customerId);
    if (index === -1) throw new Error(`Customer #${customerId} not found`);

    customers[index].name = name.trim();
    customers[index].phone = phone.trim();
    setStoredJson(CUSTOMERS_KEY, customers);

    // Update customer info in existing orders
    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
    let ordersChanged = false;
    for (const order of orders) {
      if (order.customerId === customerId) {
        order.customerName = name.trim();
        order.phoneNumber = phone.trim();
        ordersChanged = true;
      }
    }
    if (ordersChanged) {
      setStoredJson(ORDERS_KEY, orders);
    }

    return customers[index];
  },

  deleteCustomer(customerId: number): void {
    const customers = getStoredJson<StoredCustomer[]>(CUSTOMERS_KEY, []);
    setStoredJson(CUSTOMERS_KEY, customers.filter((c) => c.id !== customerId));

    const orders = getStoredJson<StoredOrder[]>(ORDERS_KEY, []);
    setStoredJson(ORDERS_KEY, orders.filter((o) => o.customerId !== customerId));
  },
};

