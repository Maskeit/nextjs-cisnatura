'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { Label } from '@/components/ui/label';
import { Loader2, MapPin, Package, CreditCard, AlertCircle, ArrowLeft } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { toast } from 'sonner';
import CartController from '@/lib/CartController';
import { getErrorMessage } from '@/lib/ApiErrors';
import AddressController from '@/lib/AddressController';
import PaymentController from '@/lib/PaymentController';
import { Cart, ShippingCalculation } from '@/interfaces/Cart';
import { Address } from '@/interfaces/Address';
import { PaymentProvider } from '@/interfaces/Payment';
import Image from 'next/image';

// Importar StripeCheckoutForm dinámicamente para evitar SSR issues
const StripeCheckoutForm = dynamic(
  () => import('@/components/payments/StripeCheckoutForm'),
  { 
    ssr: false,
    loading: () => (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    )
  }
);

/** Carrito + dirección elegida en /domicilio (guardada en localStorage). */
async function loadCheckoutData(): Promise<{ cart: Cart; address: Address } | { error: string }> {
  const selectedAddressId = Number(localStorage.getItem('selected_address_id'));
  if (!selectedAddressId) return { error: 'No se ha seleccionado una dirección de envío' };

  const [cartResponse, addressResponse] = await Promise.all([
    CartController.getCart(),
    AddressController.getAddressById(selectedAddressId),
  ]);

  if (!cartResponse.success || !cartResponse.data.items.length) return { error: 'Tu carrito está vacío' };
  if (!addressResponse.success) return { error: 'No se pudo cargar la dirección de envío' };
  return { cart: cartResponse.data, address: addressResponse.data };
}

export default function OrderSummary() {
  const router = useRouter();
  const [cart, setCart] = useState<Cart | null>(null);
  const [address, setAddress] = useState<Address | null>(null);
  const [shippingCalc, setShippingCalc] = useState<ShippingCalculation | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  
  // Estado de método de pago
  const [paymentMethod, setPaymentMethod] = useState<PaymentProvider>('stripe');
  const [showCheckout, setShowCheckout] = useState(false);

  // isLoading empieza en true; el estado se actualiza en callbacks de la promesa
  useEffect(() => {
    let ignore = false;

    loadCheckoutData()
      .then((result) => {
        if (ignore) return;
        if ('error' in result) {
          setError(result.error);
          return;
        }
        setCart(result.cart);
        setAddress(result.address);
        // shipping_cost ya viene calculado del backend (incluye categorías sin envío)
        setShippingCalc({
          shipping_price: result.cart.shipping_cost,
          order_total: result.cart.total_amount,
          free_shipping_threshold: result.cart.shipping_info?.threshold || null,
          remaining_for_free_shipping: null,
        });
      })
      .catch((err) => {
        console.error('Error al cargar datos:', err);
        if (!ignore) setError(getErrorMessage(err, 'Error al cargar los datos'));
      })
      .finally(() => {
        if (!ignore) setIsLoading(false);
      });

    return () => { ignore = true; };
  }, []);

  const handleProceedToPayment = () => {
    if (!address) {
      toast.error('No hay dirección de envío seleccionada');
      return;
    }

    if (!cart) {
      toast.error('El carrito está vacío');
      return;
    }

    if (paymentMethod === 'stripe') {
      // Mostrar el checkout embebido de Stripe
      setShowCheckout(true);
    } else {
      toast.error('Método de pago no disponible');
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto">
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
        <div className="mt-6 flex gap-4">
          <Button variant="outline" onClick={() => router.push('/carrito')}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al carrito
          </Button>
          <Button variant="outline" onClick={() => router.push('/domicilio')}>
            Seleccionar dirección
          </Button>
        </div>
      </div>
    );
  }

  if (!cart || !address) {
    return null;
  }

  const shippingCost: number = shippingCalc?.shipping_price || 0;  
  const total: number = cart.total_amount + shippingCost;

  // Si ya se mostró el checkout, renderizar solo el checkout
  if (showCheckout) {
    return (
      <div className="max-w-4xl mx-auto">
        <div className="mb-4">
          <Button variant="ghost" onClick={() => setShowCheckout(false)}>
            <ArrowLeft className="mr-2 h-4 w-4" />
            Volver al resumen
          </Button>
        </div>
        
        <StripeCheckoutForm
          addressId={address.id}
          shippingCost={shippingCost}
          onError={(error) => {
            // StripeCheckoutForm ya mostró el mensaje con toast
            console.error('Error en checkout:', error);
            setShowCheckout(false);
          }}
        />
      </div>
    );
  }

  return (
    <div className="grid lg:grid-cols-3 gap-4 md:gap-6">
      {/* Columna izquierda - Productos y Dirección */}
      <div className="lg:col-span-2 space-y-4 md:space-y-6">
        {/* Dirección de Envío */}
        <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <MapPin className="h-5 w-5" />
                Dirección de Envío
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-4 lg:p-6">
              <div className="space-y-1 md:space-y-2">
                <p className="font-medium text-sm md:text-base">{address.full_name}</p>
                <p className="text-xs md:text-sm text-muted-foreground">
                  {address.street}
                </p>
                <p className="text-xs md:text-sm text-muted-foreground">
                  {address.city}, {address.state}
                </p>
                <p className="text-xs md:text-sm text-muted-foreground">
                  {address.postal_code}, {address.country}
                </p>
                <p className="text-xs md:text-sm text-muted-foreground">
                  Tel: {address.phone}
                </p>
                {address.is_default && (
                  <Badge variant="secondary" className="mt-2">Predeterminada</Badge>
                )}
            </div>
          </CardContent>
        </Card>

        {/* Productos */}
        <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <Package className="h-5 w-5" />
                Productos ({cart.total_items})
              </CardTitle>
            </CardHeader>
            <CardContent className="p-3 md:p-4 lg:p-6">
              <div className="space-y-2 md:space-y-4">
                {cart.items.map((item) => {
                  const apiBase = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/$/, "");
                  const imageUrl = item.product.image_url
                    ? `${apiBase}${item.product.image_url}`
                    : '/placeholder.png';
                  const itemKey = item.item_type === 'protocol' 
                    ? `protocol-${item.protocol_id}` 
                    : `product-${item.product_id}`;
                  
                  return (
                    <div key={itemKey} className="flex gap-2 md:gap-4 py-3 md:py-4 border-b last:border-b-0">
                      <Link 
                        href={`/productos/${item.product.slug}`}
                        className="relative w-16 h-16 md:w-20 md:h-20 flex-shrink-0 rounded-lg overflow-hidden bg-muted"
                      >
                        <Image
                          src={imageUrl}
                          alt={item.product.name}
                          fill
                          className="object-cover"
                          sizes="(max-width: 768px) 64px, 80px"
                          unoptimized={!!item.product.image_url}
                        />
                      </Link>
                      <div className="flex-1 min-w-0">
                        <Link 
                          href={`/productos/${item.product.slug}`}
                          className="font-semibold text-sm md:text-base hover:text-primary transition-colors line-clamp-2"
                        >
                          {item.product.name}
                        </Link>
                        <p className="text-xs md:text-sm text-muted-foreground mt-0.5 md:mt-1">
                          ${item.product.price.toFixed(2)} c/u
                        </p>
                        <p className="text-xs md:text-sm text-muted-foreground">
                          Cantidad: {item.quantity}
                        </p>
                      </div>
                      <div className="text-right flex-shrink-0">
                        <p className="font-bold text-base md:text-lg text-primary">
                          ${item.subtotal.toFixed(2)}
                        </p>
                      </div>
                    </div>
                  );
              })}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Columna derecha - Resumen de Pago */}
      <div className="lg:col-span-1">
          <Card className="lg:sticky lg:top-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg md:text-xl">
                <CreditCard className="h-5 w-5" />
                Resumen de Pago
              </CardTitle>
              <CardDescription className="text-sm">
                Detalles del total a pagar
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 md:space-y-4 p-3 md:p-4 lg:p-6">
              <div className="space-y-1.5 md:space-y-2">
                <div className="flex justify-between text-xs md:text-sm">
                  <span className="text-muted-foreground">Subtotal</span>
                  <span className="font-medium">${cart.total_amount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-xs md:text-sm">
                  <span className="text-muted-foreground">Envío</span>
                  <span className={`font-medium ${shippingCost === 0 ? 'text-green-600' : ''}`}>
                    {shippingCost === 0 ? '¡Gratis!' : `$${shippingCost.toFixed(2)}`}
                  </span>
                </div>
                {shippingCalc?.free_shipping_threshold && shippingCost === 0 && (
                  <div className="bg-green-50 dark:bg-green-950 border border-green-200 dark:border-green-800 rounded-lg p-2">
                    <p className="text-xs text-green-700 dark:text-green-300 text-center font-medium">
                      ¡Tienes envío gratis en esta compra!
                    </p>
                  </div>
                )}

                <Separator />
                <div className="flex justify-between">
                  <span className="text-base md:text-lg font-semibold">Total</span>
                  <span className="text-base md:text-lg font-bold text-primary">
                    ${total.toFixed(2)} MXN
                  </span>
                </div>
              </div>

              {/* Selector de método de pago */}
              <div className="space-y-3">
                <Label className="text-sm font-medium">Método de pago</Label>
                <RadioGroup value={paymentMethod} onValueChange={(value) => setPaymentMethod(value as PaymentProvider)}>
                  {PaymentController.getAvailablePaymentMethods().map((method) => (
                    <div
                      key={method.id}
                      className={`flex items-center space-x-3 rounded-lg border p-3 md:p-4 transition-colors ${
                        !method.enabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer hover:bg-accent'
                      } ${paymentMethod === method.id ? 'border-primary bg-accent' : ''}`}
                    >
                      <RadioGroupItem value={method.id} id={method.id} disabled={!method.enabled} />
                      <Label
                        htmlFor={method.id}
                        className={`flex-1 ${!method.enabled ? 'cursor-not-allowed' : 'cursor-pointer'}`}
                      >
                        <div className="flex items-center gap-2">
                          <span className="text-lg">{method.icon}</span>
                          <div>
                            <p className="text-sm font-medium">{method.name}</p>
                            <p className="text-xs text-muted-foreground">{method.description}</p>
                          </div>
                        </div>
                      </Label>
                    </div>
                  ))}
                </RadioGroup>
              </div>

              <Alert className="py-2">
                <CreditCard className="h-3 w-3 md:h-4 md:w-4" />
                <AlertDescription className="text-[10px] md:text-xs">
                  El pago se procesará de forma segura con encriptación SSL
                </AlertDescription>
              </Alert>
            </CardContent>
            <CardFooter className="flex flex-col gap-2 md:gap-3 p-3 md:p-4 lg:p-6">
              <Button 
                className="w-full text-sm md:text-base" 
                size="lg"
                onClick={handleProceedToPayment}
              >
                <CreditCard className="mr-2 h-4 w-4" />
                Proceder al pago
              </Button>
              <Button 
                variant="outline" 
                className="w-full text-sm md:text-base"
                onClick={() => router.push('/carrito')}
              >
                Volver al carrito
              </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
