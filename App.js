import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  Image,
  TouchableOpacity,
  TextInput,
  SafeAreaView,
  StatusBar,
  Alert,
  Modal,
  ScrollView,
  ActivityIndicator,
} from 'react-native';

// Aapke Firebase Firestore ka Direct Link
const FIRESTORE_URL =
  'https://googleapis.com';

const SAMPLE_PRODUCTS = [
  {
    id: '1',
    name: 'Wireless Noise Cancelling Headphones',
    price: 2499,
    originalPrice: 4999,
    rating: 4.8,
    category: 'Electronics',
    delivery: 'Free Delivery Tomorrow',
    image: 'https://unsplash.com',
  },
  {
    id: '2',
    name: 'Men Cotton Casual Oversized T-Shirt',
    price: 599,
    originalPrice: 1299,
    rating: 4.5,
    category: 'Fashion',
    delivery: 'Express 2-Hour Delivery',
    image: 'https://unsplash.com',
  },
];

const CATEGORIES = ['All', 'Electronics', 'Fashion', 'Footwear'];

export default function App() {
  const [products, setProducts] = useState(SAMPLE_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [orders, setOrders] = useState([]);

  const [cartVisible, setCartVisible] = useState(false);
  const [adminVisible, setAdminVisible] = useState(false);
  const [ordersVisible, setOrdersVisible] = useState(false);

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [address, setAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('COD');

  const [newName, setNewName] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newOriginalPrice, setNewOriginalPrice] = useState('');
  const [newCategory, setNewCategory] = useState('Electronics');
  const [newImage, setNewImage] = useState('');

  // Firebase se Live Products aur Orders Load Karna
  const fetchFirebaseData = async () => {
    try {
      const prodRes = await fetch(`${FIRESTORE_URL}/products`);
      const prodData = await prodRes.json();
      if (prodData.documents && prodData.documents.length > 0) {
        const loadedProducts = prodData.documents.map((doc) => {
          const f = doc.fields || {};
          return {
            id: doc.name.split('/').pop(),
            name: f.name?.stringValue || 'Product',
            price: Number(f.price?.integerValue || f.price?.doubleValue || 499),
            originalPrice: Number(f.originalPrice?.integerValue || 999),
            rating: Number(f.rating?.doubleValue || f.rating?.integerValue || 4.8),
            category: f.category?.stringValue || 'Electronics',
            delivery: f.delivery?.stringValue || 'Express Delivery',
            image:
              f.image?.stringValue ||
              'https://unsplash.com',
          };
        });
        setProducts(loadedProducts);
      }

      const ordRes = await fetch(`${FIRESTORE_URL}/orders`);
      const ordData = await ordRes.json();
      if (ordData.documents) {
        const loadedOrders = ordData.documents.map((doc) => {
          const f = doc.fields || {};
          return {
            id: doc.name.split('/').pop(),
            customer: f.customer?.stringValue || 'Customer',
            phone: f.phone?.stringValue || '',
            address: f.address?.stringValue || '',
            items: f.items?.stringValue || '',
            total: Number(f.total?.integerValue || 0),
            payment: f.payment?.stringValue || 'COD',
            date: f.date?.stringValue || '',
          };
        });
        setOrders(loadedOrders);
      }
    } catch (e) {
      console.log('Fetch error:', e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFirebaseData();
  }, []);

  const filteredProducts = products.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(search.toLowerCase());
    const matchesCategory =
      selectedCategory === 'All' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const addToCart = (product) => {
    setCart([...cart, product]);
    Alert.alert('Added!', `${product.name} cart mein add ho gaya hai.`);
  };

  const removeFromCart = (index) => {
    const updatedCart = [...cart];
    updatedCart.splice(index, 1);
    setCart(updatedCart);
  };

  const totalAmount = cart.reduce((sum, item) => sum + item.price, 0);

  // Firebase mein Order Save Karna
  const placeOrder = async () => {
    if (!customerName.trim() || !customerPhone.trim() || !address.trim()) {
      Alert.alert('Details Zaroori Hain', 'Kripya apna Naam, Phone aur Address bharein.');
      return;
    }

    const itemNames = cart.map((i) => i.name).join(', ');
    const today = new Date().toLocaleDateString();

    try {
      const res = await fetch(`${FIRESTORE_URL}/orders`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            customer: { stringValue: customerName },
            phone: { stringValue: customerPhone },
            address: { stringValue: address },
            items: { stringValue: itemNames },
            total: { integerValue: String(totalAmount) },
            payment: { stringValue: paymentMethod },
            date: { stringValue: today },
          },
        }),
      });

      if (!res.ok) throw new Error('Failed');

      Alert.alert(
        'Order Confirmed! 🎉',
        `Shukriya ${customerName}! Aapka ₹${totalAmount} ka order Firebase mein save ho gaya hai.`
      );
      setCart([]);
      setAddress('');
      setCartVisible(false);
      fetchFirebaseData();
    } catch (error) {
      Alert.alert('Error', 'Order save nahi ho paya. Internet ya Firestore rules check karein.');
    }
  };

  // Firebase mein Naya Product Save Karna
  const handleAddProduct = async () => {
    if (!newName.trim() || !newPrice.trim()) {
      Alert.alert('Error', 'Product ka naam aur price zaroor likhein.');
      return;
    }

    const sellingPrice = parseInt(newPrice, 10) || 499;
    const mrpPrice = parseInt(newOriginalPrice, 10) || sellingPrice + 500;
    const imgUrl =
      newImage.trim() ||
      'https://unsplash.com';

    try {
      const res = await fetch(`${FIRESTORE_URL}/products`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fields: {
            name: { stringValue: newName },
            price: { integerValue: String(sellingPrice) },
            originalPrice: { integerValue: String(mrpPrice) },
            rating: { doubleValue: 5.0 },
            category: { stringValue: newCategory },
            delivery: { stringValue: 'Express Delivery' },
            image: { stringValue: imgUrl },
          },
        }),
      });

      if (!res.ok) throw new Error('Failed');

      setNewName('');
      setNewPrice('');
      setNewOriginalPrice('');
      setNewImage('');
      setAdminVisible(false);
      Alert.alert('Live! ✅', 'Naya product aapke Firebase database mein save ho gaya hai!');
      fetchFirebaseData();
    } catch (error) {
      Alert.alert('Error', 'Product save nahi ho paya. Firestore rules check karein.');
    }
  };

  const toggleWishlist = (id) => {
    if (wishlist.includes(id)) {
      setWishlist(wishlist.filter((item) => item !== id));
    } else {
      setWishlist([...wishlist, id]);
    }
  };

  const renderProduct = ({ item }) => {
    const discount = Math.round(
      ((item.originalPrice - item.price) / item.originalPrice) * 100
    );
    const isWishlisted = wishlist.includes(item.id);

    return (
      <View style={styles.card}>
        <TouchableOpacity
          style={styles.wishlistBtn}
          onPress={() => toggleWishlist(item.id)}
        >
          <Text style={{ fontSize: 18 }}>{isWishlisted ? '❤️' : '🤍'}</Text>
        </TouchableOpacity>

        <Image source={{ uri: item.image }} style={styles.productImage} />

        <View style={styles.cardContent}>
          <Text style={styles.categoryTag}>{item.category}</Text>
          <Text style={styles.productName} numberOfLines={2}>
            {item.name}
          </Text>

          <View style={styles.ratingRow}>
            <View style={styles.ratingBadge}>
              <Text style={styles.ratingText}>{item.rating} ★</Text>
            </View>
            <Text style={styles.deliveryText}>{item.delivery}</Text>
          </View>

          <View style={styles.priceRow}>
            <Text style={styles.price}>₹{item.price}</Text>
            <Text style={styles.originalPrice}>₹{item.originalPrice}</Text>
            <Text style={styles.discount}>{discount}% OFF</Text>
          </View>

          <TouchableOpacity
            style={styles.addBtn}
            onPress={() => addToCart(item)}
          >
            <Text style={styles.addBtnText}>🛒 Add to Cart</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#131921" />

      <View style={styles.header}>
        <Text style={styles.logo}>
          Apna<Text style={{ color: '#ff9900' }}>Mart</Text>
        </Text>

        <View style={styles.headerActions}>
          <TouchableOpacity
            style={styles.headerPillBtn}
            onPress={() => setAdminVisible(true)}
          >
            <Text style={styles.headerPillText}>+ Sell</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.headerPillBtn}
            onPress={() => setOrdersVisible(true)}
          >
            <Text style={styles.headerPillText}>📦 Orders ({orders.length})</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.cartIconContainer}
            onPress={() => setCartVisible(true)}
          >
            <Text style={{ fontSize: 22 }}>🛒</Text>
            {cart.length > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>{cart.length}</Text>
              </View>
            )}
          </TouchableOpacity>
        </View>
      </View>

      <View style={styles.searchContainer}>
        <Text style={{ fontSize: 16, marginRight: 6 }}>🔍</Text>
        <TextInput
          style={styles.searchInput}
          placeholder="Search products, brands & more..."
          value={search}
          onChangeText={setSearch}
        />
      </View>

      <View style={styles.categoryList}>
        {CATEGORIES.map((cat) => (
          <TouchableOpacity
            key={cat}
            style={[
              styles.categoryChip,
              selectedCategory === cat && styles.activeCategoryChip,
            ]}
            onPress={() => setSelectedCategory(cat)}
          >
            <Text
              style={[
                styles.categoryText,
                selectedCategory === cat && styles.activeCategoryText,
              ]}
            >
              {cat}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {loading ? (
        <ActivityIndicator size="large" color="#ff9900" style={{ marginTop: 40 }} />
      ) : (
        <FlatList
          data={filteredProducts}
          keyExtractor={(item) => item.id}
          renderItem={renderProduct}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}

      {/* Cart & Checkout Modal */}
      <Modal visible={cartVisible} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Your Cart ({cart.length})</Text>
            <TouchableOpacity onPress={() => setCartVisible(false)}>
              <Text style={styles.closeBtn}>✕ Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {cart.length === 0 ? (
              <Text style={styles.emptyText}>Aapka cart abhi khali hai.</Text>
            ) : (
              <>
                {cart.map((item, index) => (
                  <View key={index} style={styles.cartItem}>
                    <View style={{ flex: 1 }}>
                      <Text style={styles.cartItemName}>{item.name}</Text>
                      <Text style={styles.cartItemPrice}>₹{item.price}</Text>
                    </View>
                    <TouchableOpacity onPress={() => removeFromCart(index)}>
                      <Text style={{ color: '#d32f2f', fontWeight: 'bold' }}>
                        Remove
                      </Text>
                    </TouchableOpacity>
                  </View>
                ))}

                <View style={styles.checkoutBox}>
                  <Text style={styles.totalText}>Total Bill: ₹{totalAmount}</Text>

                  <TextInput
                    style={styles.inputField}
                    placeholder="Customer Name (Poora Naam)"
                    value={customerName}
                    onChangeText={setCustomerName}
                  />
                  <TextInput
                    style={styles.inputField}
                    placeholder="Mobile Number"
                    keyboardType="phone-pad"
                    value={customerPhone}
                    onChangeText={setCustomerPhone}
                  />
                  <TextInput
                    style={[styles.inputField, { minHeight: 65 }]}
                    placeholder="Delivery Address (Ghar ka pata, City, Pincode)"
                    value={address}
                    onChangeText={setAddress}
                    multiline
                  />

                  <Text style={styles.sectionLabel}>Payment Mode Chunein:</Text>
                  <View style={styles.paymentRow}>
                    <TouchableOpacity
                      style={[
                        styles.payChip,
                        paymentMethod === 'COD' && styles.activePayChip,
                      ]}
                      onPress={() => setPaymentMethod('COD')}
                    >
                      <Text
                        style={[
                          styles.payText,
                          paymentMethod === 'COD' && { color: '#fff' },
                        ]}
                      >
                        💵 Cash on Delivery
                      </Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={[
                        styles.payChip,
                        paymentMethod === 'UPI' && styles.activePayChip,
                      ]}
                      onPress={() => setPaymentMethod('UPI')}
                    >
                      <Text
                        style={[
                          styles.payText,
                          paymentMethod === 'UPI' && { color: '#fff' },
                        ]}
                      >
                        📱 UPI / GPay / PhonePe
                      </Text>
                    </TouchableOpacity>
                  </View>

                  <TouchableOpacity style={styles.orderBtn} onPress={placeOrder}>
                    <Text style={styles.orderBtnText}>
                      Confirm Order (₹{totalAmount})
                    </Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Admin Panel Modal */}
      <Modal visible={adminVisible} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Seller / Admin Panel</Text>
            <TouchableOpacity onPress={() => setAdminVisible(false)}>
              <Text style={styles.closeBtn}>✕ Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            <View style={styles.checkoutBox}>
              <Text style={styles.totalText}>Naya Product Upload Karein</Text>

              <TextInput
                style={styles.inputField}
                placeholder="Product Name (e.g. Cotton Kurti)"
                value={newName}
                onChangeText={setNewName}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Selling Price ₹ (e.g. 799)"
                keyboardType="numeric"
                value={newPrice}
                onChangeText={setNewPrice}
              />
              <TextInput
                style={styles.inputField}
                placeholder="MRP / Original Price ₹ (e.g. 1499)"
                keyboardType="numeric"
                value={newOriginalPrice}
                onChangeText={setNewOriginalPrice}
              />
              <TextInput
                style={styles.inputField}
                placeholder="Image URL (Optional)"
                value={newImage}
                onChangeText={setNewImage}
              />

              <Text style={styles.sectionLabel}>Category Chunein:</Text>
              <View style={styles.paymentRow}>
                {['Electronics', 'Fashion', 'Footwear'].map((cat) => (
                  <TouchableOpacity
                    key={cat}
                    style={[
                      styles.payChip,
                      newCategory === cat && styles.activePayChip,
                    ]}
                    onPress={() => setNewCategory(cat)}
                  >
                    <Text
                      style={[
                        styles.payText,
                        newCategory === cat && { color: '#fff' },
                      ]}
                    >
                      {cat}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <TouchableOpacity style={styles.orderBtn} onPress={handleAddProduct}>
                <Text style={styles.orderBtnText}>+ Publish Product Now</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Orders Dashboard Modal */}
      <Modal visible={ordersVisible} animationType="slide">
        <SafeAreaView style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Live Orders ({orders.length})</Text>
            <TouchableOpacity onPress={() => setOrdersVisible(false)}>
              <Text style={styles.closeBtn}>✕ Close</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalBody}>
            {orders.length === 0 ? (
              <Text style={styles.emptyText}>Abhi tak koi order nahi aaya hai.</Text>
            ) : (
              orders.map((ord) => (
                <View key={ord.id} style={styles.orderCard}>
                  <Text style={styles.orderHeaderText}>
                    Order #{ord.id.slice(-4)} • {ord.date}
                  </Text>
                  <Text style={styles.orderDetail}>
                    Customer: {ord.customer} ({ord.phone})
                  </Text>
                  <Text style={styles.orderDetail}>Address: {ord.address}</Text>
                  <Text style={styles.orderDetail}>Items: {ord.items}</Text>
                  <Text style={styles.orderAmount}>
                    Total: ₹{ord.total} ({ord.payment})
                  </Text>
                </View>
              ))
            )}
          </ScrollView>
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f4f6f8' },
  header: {
    backgroundColor: '#131921',
    padding: 14,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  logo: { fontSize: 22, fontWeight: 'bold', color: '#fff' },
  headerActions: { flexDirection: 'row', alignItems: 'center' },
  headerPillBtn: {
    backgroundColor: '#232f3e',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 16,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ff9900',
  },
  headerPillText: { color: '#ff9900', fontWeight: 'bold', fontSize: 12 },
  cartIconContainer: { position: 'relative', padding: 4 },
  badge: {
    position: 'absolute',
    right: -2,
    top: -2,
    backgroundColor: '#ff9900',
    borderRadius: 10,
    width: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
  },
  badgeText: { color: '#000', fontWeight: 'bold', fontSize: 11 },
  searchContainer: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    margin: 12,
    paddingHorizontal: 12,
    borderRadius: 10,
    alignItems: 'center',
    elevation: 3,
  },
  searchInput: { flex: 1, padding: 10, fontSize: 15 },
  categoryList: {
    flexDirection: 'row',
    paddingHorizontal: 12,
    marginBottom: 10,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#e2e8f0',
    borderRadius: 20,
    marginRight: 8,
  },
  activeCategoryChip: { backgroundColor: '#131921' },
  categoryText: { color: '#333', fontWeight: '600' },
  activeCategoryText: { color: '#fff' },
  listContainer: { paddingHorizontal: 12, paddingBottom: 20 },
  card: {
    backgroundColor: '#fff',
    borderRadius: 12,
    marginBottom: 14,
    overflow: 'hidden',
    elevation: 2,
  },
  wishlistBtn: {
    position: 'absolute',
    top: 12,
    right: 12,
    zIndex: 10,
    backgroundColor: '#fff',
    padding: 8,
    borderRadius: 20,
    elevation: 3,
  },
  productImage: { width: '100%', height: 200, resizeMode: 'cover' },
  cardContent: { padding: 14 },
  categoryTag: { fontSize: 12, color: '#888', marginBottom: 4 },
  productName: { fontSize: 16, fontWeight: 'bold', color: '#1a202c' },
  ratingRow: { flexDirection: 'row', alignItems: 'center', marginTop: 6 },
  ratingBadge: {
    backgroundColor: '#2e7d32',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
    marginRight: 8,
  },
  ratingText: { color: '#fff', fontSize: 12, fontWeight: 'bold' },
  deliveryText: { fontSize: 12, color: '#2e7d32', fontWeight: '600' },
  priceRow: { flexDirection: 'row', alignItems: 'baseline', marginTop: 8 },
  price: { fontSize: 20, fontWeight: 'bold', color: '#000', marginRight: 8 },
  originalPrice: {
    fontSize: 14,
    color: '#888',
    textDecorationLine: 'line-through',
    marginRight: 8,
  },
  discount: { fontSize: 13, color: '#d32f2f', fontWeight: 'bold' },
  addBtn: {
    backgroundColor: '#ff9900',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
  },
  addBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 15 },
  modalContainer: { flex: 1, backgroundColor: '#f4f6f8' },
  modalHeader: {
    backgroundColor: '#131921',
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: { color: '#fff', fontSize: 19, fontWeight: 'bold' },
  closeBtn: { color: '#ff9900', fontSize: 16, fontWeight: 'bold' },
  modalBody: { padding: 16 },
  emptyText: { textAlign: 'center', marginTop: 50, fontSize: 16, color: '#666' },
  cartItem: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  cartItemName: { fontSize: 15, fontWeight: 'bold', color: '#333' },
  cartItemPrice: { fontSize: 15, color: '#2e7d32', marginTop: 4 },
  checkoutBox: {
    backgroundColor: '#fff',
    padding: 16,
    borderRadius: 12,
    marginTop: 10,
  },
  totalText: { fontSize: 18, fontWeight: 'bold', marginBottom: 12 },
  inputField: {
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 10,
    marginBottom: 12,
    fontSize: 14,
  },
  sectionLabel: { fontSize: 14, fontWeight: 'bold', marginBottom: 8, color: '#333' },
  paymentRow: { flexDirection: 'row', flexWrap: 'wrap', marginBottom: 14 },
  payChip: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#e2e8f0',
    marginRight: 8,
    marginBottom: 8,
  },
  activePayChip: { backgroundColor: '#131921' },
  payText: { fontSize: 13, fontWeight: '600', color: '#333' },
  orderBtn: {
    backgroundColor: '#2e7d32',
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  orderBtnText: { color: '#fff', fontWeight: 'bold', fontSize: 16 },
  orderCard: {
    backgroundColor: '#fff',
    padding: 14,
    borderRadius: 10,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: '#ff9900',
  },
  orderHeaderText: { fontWeight: 'bold', fontSize: 15, marginBottom: 4 },
  orderDetail: { fontSize: 13, color: '#444', marginBottom: 3 },
  orderAmount: { fontSize: 15, fontWeight: 'bold', color: '#2e7d32', marginTop: 4 },
});

