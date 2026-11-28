import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Router, Route, Switch } from "wouter";
import AdminLayout from "./components/AdminLayout";
import Home from "./pages/home";
import CustomerList from "./pages/customerList";

const queryClient = new QueryClient();

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <Router>
        <AdminLayout>
          <Switch>
            <Route path="/" component={Home} />
            <Route path="/orders" component={Home} />
            <Route path="/admin/orders" component={Home} />
            <Route path="/customers" component={CustomerList} />
            <Route path="/admin/customers" component={CustomerList} />
            <Route>{() => { window.location.replace('/admin/orders'); return null; }}</Route>
          </Switch>
        </AdminLayout>
      </Router>
    </QueryClientProvider>
  );
}

export default App;
