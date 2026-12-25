/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec4, vec2, If, all, greaterThan, lessThan, float, smoothstep, mul, min, sub, abs, dot, vec3, step, any, mix, exp, add, max, fract, clamp, div, bool, Loop, Break, Continue, length } from 'three/tsl';
import { uRu0, uRu1, uRu2, uRu3, uRa_l, uRw, uRc, uRs_l, uMg0, uTm, uNz_l, uRz, uO, uKs, uBo } from '../dane.js';
import { vn } from './szum.js';
import { hs, H } from './kafelki.js';
import { hgt } from './teren.js';
import { Wm } from './wiry.js';
import { phM, sunT, irr } from './atmosfera.js';
import { sunSh } from './swiatlo.js';



/* obszar ruchu: numer (ujemny: poza), polozenie w obszarze, czas od poczatku */

export const zbR = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const o = vec4( - 1., 0., 0., - 1. ).toVar();
	const a = vec2( 0. ).toVar();
	a.assign( p.sub( uRu0.xy ).div( uRu0.z ).add( .5 ) );

	If( uRu0.w.greaterThan( 0. ).and( all( greaterThan( a, vec2( .012 ) ) ) ).and( all( lessThan( a, vec2( .988 ) ) ) ), () => {

		o.assign( vec4( 0., a, uRu0.w ) );

	} );

	a.assign( p.sub( uRu1.xy ).div( uRu1.z ).add( .5 ) );

	If( uRu1.w.greaterThan( 0. ).and( all( greaterThan( a, vec2( .012 ) ) ) ).and( all( lessThan( a, vec2( .988 ) ) ) ), () => {

		o.assign( vec4( 1., a, uRu1.w ) );

	} );

	a.assign( p.sub( uRu2.xy ).div( uRu2.z ).add( .5 ) );

	If( uRu2.w.greaterThan( 0. ).and( all( greaterThan( a, vec2( .012 ) ) ) ).and( all( lessThan( a, vec2( .988 ) ) ) ), () => {

		o.assign( vec4( 2., a, uRu2.w ) );

	} );

	a.assign( p.sub( uRu3.xy ).div( uRu3.z ).add( .5 ) );

	If( uRu3.w.greaterThan( 0. ).and( all( greaterThan( a, vec2( .012 ) ) ) ).and( all( lessThan( a, vec2( .988 ) ) ) ), () => {

		o.assign( vec4( 3., a, uRu3.w ) );

	} );

	return o;

}, { p: 'vec2', return: 'vec4' } );

export const zbL_ = /*@__PURE__*/ Fn( ( [ k ] ) => {

	If( k.lessThan( .5 ), () => {

		return uRu0.z;

	} );

	If( k.lessThan( 1.5 ), () => {

		return uRu1.z;

	} );

	If( k.lessThan( 2.5 ), () => {

		return uRu2.z;

	} );

	return uRu3.z;

}, { k: 'float', return: 'float' } );

/* guzy na masie: bloki skal, bryly sniegu, faldy ziemi, drobny popiol */

export const zbG = /*@__PURE__*/ Fn( ( [ p, k, h ] ) => {

	const a = float( vn( p.div( 2.7 ) ).sub( .5 ) ).toVar(), b = float( vn( p.div( .83 ) ).sub( .5 ) ).toVar();
	const hs = float( 0. ).toVar();

	If( k.greaterThan( 1.5 ), () => {

		hs.assign( h.mul( smoothstep( .30, 1.15, h.add( mul( 1.1, vn( p.div( 6.3 ) ).sub( .5 ) ) ).add( mul( .6, a ) ) ).sub( 1. ) ) );

	} );

	If( k.lessThan( .5 ), () => {

		return min( h.mul( .35 ), 1. ).mul( vn( p.div( 8.3 ) ).sub( .5 ).mul( 1.2 ).add( a.mul( .35 ) ) ).add( min( h, .4 ).mul( b ).mul( .35 ) );

	} );

	If( k.lessThan( 1.5 ), () => {

		return min( h.mul( .55 ), 1.15 ).mul( vn( p.div( 5.1 ) ).sub( .5 ).mul( 1.1 ).add( a.mul( .95 ) ).add( b.mul( .45 ) ) );

	} );

	If( k.lessThan( 2.5 ), () => {

		return min( h.mul( .45 ), 3.6 ).mul( vn( p.div( 12.3 ) ).sub( .5 ) ).mul( 1.7 ).add( min( h.mul( .5 ), 1.7 ).mul( vn( p.div( 4.7 ) ).sub( .5 ) ).mul( 1.5 ) ).add( min( h, .8 ).mul( a.mul( .9 ).add( b.mul( .35 ) ) ) ).add( hs );

	} );

	const g = float( sub( 1., abs( mul( 2., vn( vec2( dot( p, vec2( .626, - .780 ) ).div( 6.4 ), dot( p, vec2( .780, .626 ) ).div( 31. ) ).add( mul( .35, a ) ) ) ).sub( 1. ) ) ) ).toVar();

	return min( h.mul( .4 ), 1.4 ).mul( vn( p.div( 9.1 ) ).sub( .5 ).mul( 1.1 ).add( vn( p.div( 3.9 ) ).sub( .5 ).mul( .8 ) ).add( g.sub( .5 ).mul( 1.3 ) ) ).add( min( h, .4 ).mul( a.mul( .6 ).add( b.mul( .3 ) ) ) ).add( hs );

}, { p: 'vec2', k: 'float', h: 'float', return: 'float' } );

/* zmiana wysokosci terenu; przy desce snieznej krawedz ostra */

export const zbZ = /*@__PURE__*/ Fn( ( [ k, z, h ] ) => {

	If( k.greaterThan( .5 ).and( k.lessThan( 1.5 ) ).and( z.lessThan( 0. ) ), () => {

		return float( .4 ).mul( z ).mul( sub( 1., smoothstep( .75, 1.25, z.negate() ) ) ).sub( mul( 1.75, smoothstep( .75, 1.25, z.negate() ) ) );

	} );

	return z;

}, { k: 'float', z: 'float', h: 'float', return: 'float' } );

export const zbH = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const o = vec4( zbR( p ) ).toVar();

	If( o.x.lessThan( 0. ), () => {

		return z;

	} );

	const f = vec4( uRa_l( vec3( o.yz, o.x ), 0. ) ).toVar();

	return z.add( zbZ( o.x, f.x, f.y ) ).add( zbG( p, o.x, f.y ) );

}, { p: 'vec2', z: 'float', return: 'float' } );

/* oblok: x gestosc, y bezpieczny krok, z wysokosc wzgledna, w szum */

export const zbC = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const u = vec2( p.xy.sub( uRw.xy ).div( uRw.z ).add( .5 ) ).toVar();
	const kp = float( step( uRc.x, .5 ) ).toVar();

	If( any( lessThan( u, vec2( .012 ) ) ).or( any( greaterThan( u, vec2( .988 ) ) ) ), () => {

		return vec4( 0., mix( 16., 90., kp ), 0., 0. );

	} );

	const s = vec4( uRs_l( vec3( u, uRc.x ), 0. ) ).toVar();
	const a = float( uRw.w.sub( s.x ) ).toVar();

	If( s.w.lessThan( .8 ).or( a.lessThanEqual( 0. ) ), () => {

		return vec4( 0., mix( 11., 48., kp ), 0., 0. );

	} );

	const H = float( mix( s.w.mul( sub( 1., exp( a.negate().div( 4.5 ) ) ) ).mul( mix( 1., .62, smoothstep( 12., 60., a ) ) ), s.w.mul( add( .20, mul( .80, sub( 1., exp( a.negate().div( 16. ) ) ) ) ) ).mul( add( 1., mul( .013, min( a, 110. ) ) ) ), kp ).add( .5 ) ).toVar();
	const h = float( z.sub( hgt( p.xy, 1. ) ).add( mix( 1.5, 7., kp ) ) ).toVar();

	If( h.greaterThan( H.mul( 1.25 ) ), () => {

		return vec4( 0., max( h.sub( H.mul( 1.2 ) ).mul( .42 ), mix( 2.2, 14., kp ) ), 0., 0. );

	} );

	const v = vec2( s.yz.mul( exp( a.negate().div( mix( 8., 24., kp ) ) ) ).mul( .8 ).add( uMg0.zw.mul( mix( 1.2, 3.5, kp ) ) ) ).toVar();
	const P_ = float( mix( 5., 12., kp ) ).toVar();
	const k0 = float( fract( uTm.div( P_ ) ) ).toVar(), k1 = float( fract( uTm.div( P_ ).add( .5 ) ) ).toVar(), w = float( abs( k0.mul( 2. ).sub( 1. ) ) ).toVar();
	const up = float( mix( 1.6, 7.5, kp ).mul( uTm ) ).toVar();
	const L_ = vec2( mix( vec2( 74., 24. ), vec2( 640., 205. ), kp ) ).toVar();
	const A = vec3( p.xy.sub( v.mul( P_ ).mul( k0.sub( .5 ) ) ), z.sub( up ) ).toVar(), B = vec3( p.xy.sub( v.mul( P_ ).mul( k1.sub( .5 ) ) ).add( 331. ), z.sub( up ) ).toVar();
	const n = float( mix( uNz_l( A.div( L_.x ), 0. ).r.mul( .60 ).add( uNz_l( A.yzx.div( L_.y ), 0. ).r.mul( .40 ) ), uNz_l( B.div( L_.x ), 0. ).r.mul( .60 ).add( uNz_l( B.yzx.div( L_.y ), 0. ).r.mul( .40 ) ), w ) ).toVar();
	const x = float( max( h, 0. ).div( H ) ).toVar();
	const zn = float( mix( exp( max( a.sub( 9. ), 0. ).negate().div( 26. ) ), exp( max( a.sub( 32. ), 0. ).negate().div( 85. ) ), kp ).mul( uRc.y ) ).toVar();
	n.assign( clamp( n.sub( .5 ).mul( mix( 1.25, 1.65, kp ) ).add( .5 ), 0., 1. ) );
	const t = float( sub( 1., n ).mul( add( .52, mul( .62, x ) ) ).add( mul( .42, sub( 1., zn ) ) ) ).toVar();
	const d = float( smoothstep( 0., mix( .20, .12, kp ), sub( 1., x.mul( .92 ) ).mul( .86 ).sub( t ).add( .10 ) ).mul( sub( 1., mul( .35, x ) ) ).mul( smoothstep( 0., 1.2, a ) ).mul( mix( .35, 1., zn ) ) ).toVar();

	return vec4( d, mix( 2.4, 13., kp ), x, n );

}, { p: 'vec3', z: 'float', return: 'vec4' } );

export const zbM = /*@__PURE__*/ Fn( ( [ d, ds, jt ] ) => {

	const r_ = Wm().toVar();
	r_.get( 'c' ).assign( vec4( 0. ) );
	r_.get( 't' ).assign( ds );

	If( uRc.x.lessThan( - .5 ), () => {

		return r_;

	} );

	const kp = float( step( uRc.x, .5 ) ).toVar();
	const di = vec3( div( 1., d.add( vec3( 1e-6 ) ) ) ).toVar();
	const lo = vec3( uRw.xy.sub( uRw.z.mul( .5 ) ), uRz.x ).toVar(), hi = vec3( uRw.xy.add( uRw.z.mul( .5 ) ), uRz.y ).toVar();
	const a = vec3( lo.sub( uO ).mul( di ) ).toVar(), b = vec3( hi.sub( uO ).mul( di ) ).toVar();
	const mn = vec3( min( a, b ) ).toVar(), mx = vec3( max( a, b ) ).toVar();
	const t0 = float( max( max( mn.x, mn.y ), max( mn.z, 0. ) ) ).toVar(), t1 = float( min( min( mx.x, mx.y ), min( mx.z, ds ) ) ).toVar();

	If( t1.lessThanEqual( t0 ), () => {

		return r_;

	} );

	const sg = float( mix( .11, .034, kp ) ).toVar();

	If( uRc.x.greaterThan( 1.5 ), () => {

		sg.assign( .050 );

	} );

	const cd = vec3( mix( vec3( .90, .92, .95 ), vec3( .232, .206, .188 ), kp ) ).toVar();

	If( uRc.x.greaterThan( 1.5 ), () => {

		cd.assign( vec3( .565, .455, .345 ) );

	} );

	const mu = float( dot( d, uKs ) ).toVar();
	const pf = float( mix( .40, .235, kp ).add( mix( .42, .12, kp ).mul( min( phM( mu ), 2. ) ) ) ).toVar();
	const E = vec3( sunT( uRz.x.add( 400. ) ) ).toVar(), I = vec3( irr( uRz.x.add( 300. ) ).mul( .34 ).add( vec3( .0015, .002, .003 ) ) ).toVar();
	const T = float( 1. ).toVar(), wt = float( 0. ).toVar();
	const L = vec3( 0. ).toVar();
	const t = float( t0 ).toVar();
	const f = bool( true ).toVar();
	const shc = float( 1. ).toVar();

	Loop( 130, ( { i } ) => {

		If( t.greaterThanEqual( t1 ).or( T.lessThan( .02 ) ), () => {

			Break();

		} );

		const p = vec3( uO.add( d.mul( t ) ) ).toVar();
		const z = float( p.z.add( dot( d.xy, d.xy ).mul( t ).mul( t ).div( 12742000. ) ) ).toVar();
		const q = vec4( zbC( p, z ) ).toVar();
		const dt = float( max( q.y, t.mul( mix( .006, .0045, kp ) ) ) ).toVar();

		If( f, () => {

			t.addAssign( dt.mul( jt ) );
			f.assign( false );
			Continue();

		} );

		If( q.x.greaterThan( .004 ), () => {

			const l1 = float( mix( 9., 60., kp ) ).toVar(), l2 = float( mix( 26., 190., kp ) ).toVar();
			const ta = float( zbC( p.add( uKs.mul( l1 ) ), z.add( uKs.z.mul( l1 ) ) ).x.mul( l1 ).mul( mix( 1.4, 2.2, kp ) ).add( zbC( p.add( uKs.mul( l2 ) ), z.add( uKs.z.mul( l2 ) ) ).x.mul( l2 ) ).mul( sg ) ).toVar();

			If( i.mod( 6 ).equal( 0 ), () => {

				shc.assign( sunSh( vec3( p.xy, z.add( 15. ) ) ) );

			} );

			const al = vec3( cd.mul( mix( .80, 1.22, q.z ) ).mul( mix( add( .72, mul( .52, q.w ) ), add( .38, mul( 1.10, q.w ) ), kp ) ) ).toVar();
			const S = vec3( al.mul( E.mul( shc ).mul( exp( ta.negate() ).mul( pf ).add( mul( .10, exp( ta.negate().mul( .22 ) ) ) ) ).add( I.mul( add( .42, mul( .75, clamp( q.z, 0., 1. ) ) ) ).mul( add( .45, mul( .55, exp( ta.negate().mul( .4 ) ) ) ) ) ) ) ).toVar();

			If( kp.greaterThan( .5 ), () => {

				const g_ = float( exp( q.z.negate().mul( 9. ) ).mul( uRc.z ) ).toVar();
				S.addAssign( vec3( 1., .20, .03 ).mul( g_ ).mul( .05 ).mul( sub( 1., q.w ) ) );

			} );

			If( uBo.w.greaterThan( 0. ), () => {

				const gb = float( length( p.sub( uBo.xyz ) ) ).toVar();
				S.addAssign( vec3( .55, .64, 1. ).mul( uBo.w ).mul( exp( gb.negate().div( 1600. ) ) ).mul( .5 ) );

			} );

			const tr = float( exp( q.x.negate().mul( sg ).mul( dt ) ) ).toVar();
			L.addAssign( T.mul( S ).mul( sub( 1., tr ) ) );
			wt.addAssign( T.mul( sub( 1., tr ) ).mul( t ) );
			T.mulAssign( tr );

		} );

		t.addAssign( dt );

	} );

	const al_ = float( sub( 1., T ) ).toVar();

	If( al_.greaterThan( .001 ), () => {

		r_.get( 't' ).assign( wt.div( al_ ) );

	} );

	r_.get( 'c' ).assign( vec4( L, al_ ) );

	return r_;

}, { d: 'vec3', ds: 'float', jt: 'float', return: 'Wm' } );
