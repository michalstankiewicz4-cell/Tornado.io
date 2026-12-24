/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec2, float, clamp, If, mul, smoothstep, mix, vec3, sub, add, max, exp, dot } from 'three/tsl';
import { uWv, uD_l, uCh, uTm, uNz_l, uKs, uMg, uFr } from '../dane.js';


export const chK = /*@__PURE__*/ Fn( ( [ p ] ) => {

	const q = vec2( p.sub( uWv ).div( 52000. ) ).toVar();
	const a = float( uD_l( q, 6., 0. ).r ).toVar(), b = float( uD_l( vec2( q.y, q.x.negate() ).mul( 3.3 ).add( uWv.mul( .0000040 ) ).add( .31 ), 6., 0. ).r ).toVar();
	const c = float( a.mul( .62 ).add( b.mul( .38 ) ) ).toVar();

	return clamp( c.sub( 1. ).add( uCh.x ).div( .22 ), 0., 1. );

}, { p: 'vec2', return: 'float' } );

export const chD = /*@__PURE__*/ Fn( ( [ p, z, dt ] ) => {

	const h = float( z.sub( uCh.z ).div( uCh.w.sub( uCh.z ) ) ).toVar();

	If( h.lessThanEqual( 0. ).or( h.greaterThanEqual( 1. ) ), () => {

		return 0.;

	} );

	h.subAssign( mul( .17, uD_l( p.xy.sub( uWv.mul( 1.2 ) ).div( 15000. ), 6., 0. ).g ).mul( smoothstep( .45, .95, uCh.x ) ) );

	If( h.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const k = float( chK( p.xy.add( vec2( 420., 150. ).mul( h ) ) ) ).toVar();

	If( k.lessThanEqual( 0. ), () => {

		return 0.;

	} );

	const ht = float( mix( .30, 1., k.mul( k ) ) ).toVar();
	const s = float( smoothstep( 0., .35, k ).mul( smoothstep( 0., .05, h ) ).mul( smoothstep( 1., .35, h.div( ht ) ) ) ).toVar();

	If( s.lessThanEqual( .01 ), () => {

		return 0.;

	} );

	const q = vec3( p.sub( vec3( uWv.mul( 1.12 ), uTm.negate().mul( 2. ) ) ) ).toVar();
	const n = float( uNz_l( q.div( 4300. ), 0. ).r ).toVar();

	If( dt.greaterThan( .02 ), () => {

		n.assign( n.mul( .70 ).add( mul( .30, mix( .56, uNz_l( q.yzx.div( 930. ), 0. ).r, dt ) ) ) );

	} ).Else( () => {

		n.assign( n.mul( .70 ).add( .168 ) );

	} );

	const t = float( sub( 1., n ).mul( 1.18 ).mul( sub( 1., mul( .35, smoothstep( .75, 1., k ) ) ) ) ).toVar();

	return smoothstep( 0., .26, s.sub( t ) ).mul( add( .55, mul( .45, h ) ) ).mul( uCh.y );

}, { p: 'vec3', z: 'float', dt: 'float', return: 'float' } );

export const chSh = /*@__PURE__*/ Fn( ( [ p ] ) => {

	If( uCh.x.lessThanEqual( .01 ), () => {

		return 1.;

	} );

	const cv = float( clamp( uCh.x.mul( 1.2 ).sub( .35 ), 0., 1. ) ).toVar();

	If( uKs.z.lessThan( .02 ), () => {

		return float( 1. ).sub( mul( .9, cv ) );

	} );

	const g = float( uCh.z.add( mul( .25, uCh.w.sub( uCh.z ) ) ).sub( p.z ) ).toVar();
	const k = float( chK( p.xy.add( uKs.xy.div( max( uKs.z, .05 ) ).mul( max( g, 0. ) ) ) ) ).toVar();
	const s = float( exp( k.negate().mul( k ).mul( 4.5 ).mul( uCh.y ) ) ).toVar();

	return mix( 1., max( s, .03 ), smoothstep( - 900., 100., g ) );

}, { p: 'vec3', return: 'float' } );

export const mgl = /*@__PURE__*/ Fn( ( [ p, z ] ) => {

	const h = float( z.sub( 600. ).div( uMg.y.sub( 600. ) ) ).toVar();

	If( h.greaterThanEqual( 1. ), () => {

		return 0.;

	} );

	const q = vec3( p.sub( vec3( uWv.mul( mix( 1., 7., uMg.w ) ), uTm.negate().mul( mix( 1., 9., uMg.w ) ) ) ) ).toVar();
	const n = float( uNz_l( q.div( mix( 5200., 3400., uMg.w ) ), 0. ).r.mul( .65 ).add( uNz_l( q.zxy.div( 1150. ), 0. ).r.mul( .35 ) ) ).toVar();
	const m = float( 1. ).toVar();

	If( uMg.w.greaterThan( .01 ), () => {

		const s = float( dot( p.xy, uFr.xy ).add( mul( 900., n.sub( .5 ) ) ).sub( sub( 1., h ).mul( 1500. ) ) ).toVar();
		m.assign( mix( 1., smoothstep( 0., 1300., uFr.z.sub( s ) ).mul( smoothstep( 0., 2500., s.sub( uFr.w ) ) ).mul( add( 1., mul( 1.6, exp( max( uFr.z.sub( s ), 0. ).negate().div( 3000. ) ) ) ) ), uMg.w ) );

	} );

	return clamp( sub( 1.02, h ).sub( sub( 1., n ).mul( mix( .95, .75, uMg.w ) ) ).mul( 3.2 ), 0., 1. ).mul( add( .5, mul( .8, n ) ) ).mul( m );

}, { p: 'vec3', z: 'float', return: 'float' } );
