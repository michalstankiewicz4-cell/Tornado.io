/* TSL: przeniesione z wersji WebGL 2 */
import { struct, Fn, vec4, float, length, If, vec3, vec2, add, mul, smoothstep, select, fract, floor, sqrt, cos, sin, pow, sub, step, mix, exp, normalize, min, abs, max, cross, dot } from 'three/tsl';
import { uO, uMg0, uWi, uTg, uTm, uBs, uVP, uPix, uKs } from '../dane.js';
import { h2, vn } from './szum.js';
import { gjB, gjA } from './geotermia.js';
import { sunSh } from './swiatlo.js';
import { irr, sunT, PI } from './atmosfera.js';


export const Pw = struct( {
	kl: 'vec4',
	Q: 'vec2',
	K: 'vec4'
}, 'Pw' );

/* para, krople i strugi: f = polozenie i rozmiar zrodla, g = trzy liczby losowe i rodzaj */

export const paraV = /*@__PURE__*/ Fn( ( [ f, g, q ] ) => {

	const r_ = Pw().toVar();
	r_.get( 'kl' ).assign( vec4( 0., 0., - 1., 1. ) );
	r_.get( 'Q' ).assign( q );
	r_.get( 'K' ).assign( vec4( 0. ) );
	const d0 = float( length( f.xyz.sub( uO ) ) ).toVar();

	If( d0.greaterThan( 4200. ), () => {

		return r_;

	} );

	const k = float( g.w ).toVar();
	const p = vec3( f.xyz ).toVar(), v = vec3( 0., 0., 1. ).toVar();
	const W_ = vec2( uMg0.zw.mul( add( .7, mul( 1.6, uWi ) ) ) ).toVar();
	const s = float( 1. ).toVar(), al = float( 0. ).toVar(), wd = float( 0. ).toVar(), dl = float( 1. ).toVar();
	const zm = float( add( 1., mul( .7, smoothstep( 16., - 6., uTg ) ) ) ).toVar();

	If( k.lessThan( 1.5 ), () => {

		const T0 = float( select( k.lessThan( .5 ), 7.5, 6. ).mul( add( .75, mul( .6, g.z ) ) ) ).toVar();
		const n_ = float( uTm.div( T0 ).add( g.z.mul( 17.3 ) ) ).toVar();
		const t = float( fract( n_ ) ).toVar();
		const c = float( floor( n_ ) ).toVar();
		const a = float( mul( 6.283, h2( vec2( c.mul( .37 ).add( g.x.mul( 91. ) ), g.y.mul( 53. ) ) ) ) ).toVar(), b = float( sqrt( h2( vec2( c.mul( .73 ).add( g.y.mul( 37. ) ), g.x.mul( 71. ) ) ) ).mul( f.w ) ).toVar();
		p.xy.addAssign( vec2( cos( a ), sin( a ) ).mul( b ) );
		const tt = float( t.mul( T0 ) ).toVar();
		p.z.addAssign( select( k.lessThan( .5 ), .75, 2.6 ).mul( tt ).mul( add( .7, mul( .6, g.y ) ) ).add( mul( .10, tt ).mul( tt ) ) );
		p.xy.addAssign( W_.mul( mul( .35, tt ).add( mul( .10, tt ).mul( tt ) ) ).add( mul( .8, vec2( vn( vec2( tt.mul( .5 ), g.x.mul( 40. ) ) ), vn( vec2( tt.mul( .5 ).add( 9. ), g.y.mul( 40. ) ) ) ).sub( .5 ) ).mul( tt ).mul( .5 ) ) );
		s.assign( select( k.lessThan( .5 ), add( .9, mul( .075, f.w ) ), .35 ).add( select( k.lessThan( .5 ), .55, .75 ).mul( tt ) ) );
		al.assign( select( k.lessThan( .5 ), .20, .30 ).mul( zm ).mul( smoothstep( 0., .16, t ) ).mul( pow( sub( 1., t ), 1.4 ) ) );

	} ).ElseIf( k.lessThan( 3.5 ), () => {

		/* woda: tor rzutu z oporem powietrza */

		const B = float( step( 2.5, k ) ).toVar();
		const T0 = float( mix( 5.6, 3.6, B ) ).toVar();
		const n_ = float( uTm.div( T0 ).add( g.z ) ).toVar();
		const t = float( fract( n_ ).mul( T0 ) ).toVar();
		const c = float( floor( n_ ) ).toVar();
		const h = float( h2( vec2( c.mul( .61 ).add( g.x.mul( 47. ) ), g.y.mul( 83. ) ) ) ).toVar(), h1 = float( h2( vec2( c.mul( .27 ).add( g.y.mul( 61. ) ), g.x.mul( 29. ) ) ) ).toVar();
		const E = float( select( B.greaterThan( .5 ), gjB( uTm.sub( t ) ), gjA( uTm.sub( t ) ) ) ).toVar();

		If( E.lessThan( .03 ), () => {

			return r_;

		} );

		const v0 = float( mix( 34., 23., B ).mul( sqrt( E ) ).mul( mix( add( .30, mul( .70, pow( h, .55 ) ) ), add( .50, mul( .50, sqrt( h ) ) ), B ) ) ).toVar();
		const an = float( mul( 6.283, h1 ) ).toVar(), ro = float( mix( .020, .12, B ).mul( add( .15, mul( 1.2, g.x ) ) ).mul( sub( 1.3, mul( .6, h ) ) ) ).toVar();
		const op = float( add( .16, mul( .22, g.y ) ) ).toVar();
		const e_ = float( sub( 1., exp( op.negate().mul( t ) ) ).div( op ) ).toVar();
		const dr = vec3( cos( an ).mul( ro ), sin( an ).mul( ro ), 1. ).toVar();
		p.addAssign( dr.mul( v0 ).mul( e_ ) );
		p.xy.addAssign( vec2( cos( an ), sin( an ) ).mul( f.w ).mul( g.y ).add( W_.mul( .10 ).mul( t ).mul( t ) ) );
		const vz = float( v0.mul( exp( op.negate().mul( t ) ) ).sub( mul( 9.81, e_ ).mul( .92 ) ) ).toVar();
		p.z.addAssign( float( - 4.6 ).mul( t ).mul( t ).mul( sub( 1., mul( .12, op ).mul( t ) ) ) );

		If( p.z.lessThan( f.z.sub( .5 ) ).and( t.greaterThan( .4 ) ), () => {

			return r_;

		} );

		v.assign( normalize( vec3( dr.xy.mul( v0 ).mul( exp( op.negate().mul( t ) ) ).add( W_.mul( .2 ).mul( t ) ), vz ) ) );
		wd.assign( 1. );
		dl.assign( add( 1., min( abs( vz ).mul( .085 ), 1.7 ) ) );
		s.assign( add( .15, mul( .17, h1 ) ).mul( add( 1., mul( 1.15, t ) ) ).mul( mix( 1., .85, B ) ) );
		al.assign( mul( .60, smoothstep( 0., .05, t ) ).mul( smoothstep( 5.4, 2.2, t ) ) );

	} ).Else( () => {

		/* para z wyrzutu */

		const B = float( step( 4.5, k ) ).toVar();
		const T0 = float( mix( 13., 9., B ) ).toVar();
		const n_ = float( uTm.div( T0 ).add( g.z ) ).toVar();
		const t = float( fract( n_ ).mul( T0 ) ).toVar();
		const c = float( floor( n_ ) ).toVar();
		const h = float( h2( vec2( c.mul( .61 ).add( g.x.mul( 47. ) ), g.y.mul( 83. ) ) ) ).toVar();
		const E = float( select( B.greaterThan( .5 ), gjB( uTm.sub( t ) ), gjA( uTm.sub( t ) ) ) ).toVar();

		If( E.lessThan( .03 ), () => {

			return r_;

		} );

		const v0 = float( mix( 30., 17., B ).mul( sqrt( E ) ).mul( add( .35, mul( .65, h ) ) ) ).toVar();
		const e_ = float( sub( 1., exp( float( - .75 ).mul( t ) ) ).div( .75 ) ).toVar();
		p.z.addAssign( v0.mul( e_ ).add( mul( 1.5, t ) ) );
		const an = float( mul( 6.283, g.x ) ).toVar();
		p.xy.addAssign( vec2( cos( an ), sin( an ) ).mul( f.w.mul( g.y ).add( mul( .55, t ).mul( g.y ) ) ).add( W_.mul( mul( .9, t ).add( mul( .22, t ).mul( t ) ) ) ) );
		s.assign( add( .6, mul( 1.45, t ).mul( add( .7, mul( .6, g.y ) ) ) ) );
		al.assign( mul( .34, zm ).mul( smoothstep( .1, 1.5, t ) ).mul( pow( max( sub( 1., t.div( T0 ) ), 0. ), 1.3 ) ) );

	} );

	const e = vec3( p.sub( uO ) ).toVar();
	const d = float( length( e ) ).toVar();
	const of_ = vec3( uBs.mul( vec3( q.mul( s ), 0. ) ) ).toVar();

	If( wd.greaterThan( .5 ), () => {

		const a = vec3( normalize( cross( e, v ) ) ).toVar();
		of_.assign( a.mul( q.x ).mul( s ).add( v.mul( q.y ).mul( s ).mul( dl ) ) );

	} );

	const e2 = vec3( e.add( of_ ) ).toVar();
	e2.z.subAssign( dot( e2.xy, e2.xy ).div( 12742000. ) );
	r_.get( 'kl' ).assign( uVP.mul( vec4( e2, 1. ) ) );
	const px = float( s.div( max( d.mul( uPix ), 1e-4 ) ) ).toVar();
	const sh = float( sunSh( p.add( vec3( 0., 0., 3. ) ) ) ).toVar();
	const pr = float( pow( max( dot( normalize( e ), uKs ), 0. ), 5. ) ).toVar();
	const Ik = vec3( irr( p.z ) ).toVar();
	Ik.assign( mix( Ik, vec3( dot( Ik, vec3( .30, .40, .30 ) ) ), .60 ).mul( 1.15 ) );
	const co = vec3( sunT( p.z ).mul( sh.mul( add( .34, mul( .95, pr ) ).add( mul( .22, max( uKs.z, 0. ) ) ) ).add( mul( .03, max( uKs.z, 0. ) ) ) ).add( Ik ).add( vec3( .004, .005, .007 ) ).mul( .88 ).div( PI ) ).toVar();
	r_.get( 'K' ).assign( vec4( co.mul( mix( 1., 1.12, wd ) ), al.mul( min( 1., px.mul( 1.4 ) ) ).mul( smoothstep( .8, add( 2., s.mul( 1.2 ) ), d ) ) ) );

	return r_;

}, { f: 'vec4', g: 'vec4', q: 'vec2', return: 'Pw' } );

export const paraF = /*@__PURE__*/ Fn( ( [ Q, K ] ) => {

	const r2 = float( dot( Q, Q ) ).toVar();

	If( r2.greaterThan( 1. ), () => {

		return vec4( 0. );

	} );

	const n = float( vn( Q.mul( 1.9 ).add( K.a.mul( 131. ) ) ).mul( .55 ).add( vn( Q.mul( 4.3 ).add( K.a.mul( 77. ) ) ).mul( .30 ) ).add( vn( Q.mul( 9.7 ).add( 3. ) ).mul( .15 ) ) ).toVar();
	const a = float( K.a.mul( sub( 1., r2 ) ).mul( smoothstep( .12, .72, n.add( mul( .42, sub( 1., r2 ) ) ).sub( .12 ) ) ) ).toVar();

	return vec4( K.rgb.mul( add( .86, mul( .28, n ) ) ).mul( a ), a );

}, { Q: 'vec2', K: 'vec4', return: 'vec4' } );
