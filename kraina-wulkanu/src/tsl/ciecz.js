/* TSL: przeniesione z wersji WebGL 2 */
import { Fn, vec3, max, normalize, float, Loop, If, Break, clamp, log2, vec4, mix, smoothstep, add, mul, exp, sub, vec2, floor, mod, fract, length, sin, abs, struct, step, cos, bool, reflect, dot, pow } from 'three/tsl';
import { uOr_l, uSn, uSw, uKs, uCh, uOv, uOp, uTm, uO, uPix, uRp, uD_s, uWi, uZi } from '../dane.js';
import { hgt, iu } from './teren.js';
import { air, PI, sunT, irr, irr0 } from './atmosfera.js';
import { sunSh } from './swiatlo.js';
import { chK } from './chmury.js';
import { h2, vn } from './szum.js';
import { oRO, roJ, oBG, oBZ, oBL, blW, osH, blR, bgR, bgZ } from './osobliwosci.js';



/* odbicie w gladkiej cieczy: niebo z chmurami, a przy horyzoncie teren z mapy barw */

export const odb = /*@__PURE__*/ Fn( ( [ P_, v ] ) => {

	const k = vec3( v ).toVar();
	k.z.assign( max( k.z, .012 ) );
	k.assign( normalize( k ) );
	const t = float( 9. ).toVar(), h_ = float( - 1. ).toVar();

	Loop( 20, () => {

		const q = vec3( P_.add( k.mul( t ) ) ).toVar();

		If( q.z.greaterThan( 4300. ), () => {

			Break();

		} );

		If( q.z.lessThan( hgt( q.xy, clamp( log2( t.mul( .02 ) ), 0., 6. ) ) ), () => {

			h_.assign( t );
			Break();

		} );

		t.mulAssign( 1.5 );

	} );

	If( h_.greaterThan( 0. ), () => {

		const q = vec3( P_.add( k.mul( h_ ) ) ).toVar();
		const a4 = vec4( uOr_l( iu( q.xy ), clamp( log2( h_.mul( .004 ) ), 0., 6. ) ) ).toVar();
		const al = vec3( mix( a4.rgb.mul( a4.rgb ), vec3( .84, .865, .91 ), max( smoothstep( - 60., 170., a4.a.mul( 5100. ).sub( 2600. ).sub( uSn ) ), smoothstep( .40, .75, uSw ).mul( .9 ) ) ) ).toVar();
		const a = air( k, h_, 5, 0. ).toVar();

		return al.div( PI ).mul( sunT( q.z ).mul( max( uKs.z.mul( .8 ).add( .1 ), 0. ) ).mul( sunSh( q.add( vec3( 0., 0., 20. ) ) ) ).add( irr( q.z ).mul( .8 ) ).add( vec3( .004, .006, .009 ) ) ).mul( a.get( 'T' ) ).add( a.get( 'L' ) );

	} );

	const c = vec3( air( k, 3e5, 10, 0. ).get( 'L' ) ).toVar();

	If( uCh.x.greaterThan( .01 ), () => {

		const tc = float( uCh.z.add( 250. ).sub( P_.z ).div( max( k.z, .03 ) ) ).toVar();
		const kc = float( chK( P_.xy.add( k.xy.mul( tc ) ) ) ).toVar();
		c.assign( mix( c, sunT( 4600. ).mul( add( .03, mul( .16, exp( kc.negate().mul( 2.6 ).mul( uCh.y ) ) ) ) ).add( irr0( 4000. ).mul( mix( .24, .15, uOv ) ) ), max( sub( 1., exp( kc.negate().mul( kc ).mul( 5. ).mul( uCh.y ) ) ).mul( smoothstep( 1.1e5, 4.5e4, tc ) ), mul( .92, uOv ) ) ) );

	} );

	return c;

}, { P_: 'vec3', v: 'vec3', return: 'vec3' } );

/* kregi deszczu na gladkiej wodzie */

export const krg = /*@__PURE__*/ Fn( ( [ p, fp ] ) => {

	const g = vec2( 0. ).toVar();

	If( uOp.x.greaterThan( .01 ).and( fp.lessThan( .05 ) ), () => {

		Loop( 2, ( { i } ) => {

			const fi = float( i ).toVar();
			const q = vec2( p.div( add( .42, mul( .2, fi ) ) ).add( fi.mul( 17.3 ) ) ).toVar();
			const ci = vec2( floor( q ) ).toVar();
			const h = float( h2( mod( ci, 1024. ).add( fi.mul( 31. ) ) ) ).toVar();
			const tq = float( fract( uTm.mul( 1.4 ).add( h ) ) ).toVar();
			const e = vec2( fract( q ).sub( .5 ).sub( vec2( fract( h.mul( 53.7 ) ), fract( h.mul( 91.3 ) ) ).sub( .5 ).mul( .35 ) ) ).toVar();
			const rr = float( length( e ) ).toVar(), x = float( rr.sub( tq.mul( .42 ) ) ).toVar();
			g.addAssign( e.div( max( rr, .02 ) ).mul( sin( x.mul( 70. ) ) ).mul( smoothstep( .09, .0, abs( x ) ) ).mul( sub( 1., tq ) ) );

		} );

	} );

	return g.mul( .42 ).mul( uOp.x ).mul( smoothstep( .05, .015, fp ) );

}, { p: 'vec2', fp: 'float', return: 'vec2' } );

export const Cv = struct( {
	P: 'vec3',
	rel: 'vec3'
}, 'Cv' );

export const cieczV = /*@__PURE__*/ Fn( ( [ q, ro ] ) => {

	const r_ = Cv().toVar();
	const p = vec2( 0. ).toVar();
	const z = float( 0. ).toVar();

	If( ro.greaterThan( .5 ), () => {

		p.assign( oRO.add( q.mul( 165. ) ) );
		const j = vec3( roJ( p ) ).toVar();
		z.assign( j.z );

		If( j.x.sub( j.y ).greaterThan( 9. ), () => {

			z.assign( j.z.sub( 60. ) );

		} );

	} ).ElseIf( ro.lessThan( - .5 ), () => {

		p.assign( oBG.add( q.mul( 165. ) ) );
		z.assign( oBZ );

	} ).Else( () => {

		p.assign( oBL.add( q.mul( 165. ) ) );
		z.assign( hgt( p, 0. ).add( blW() ) );

	} );

	const P_ = vec3( p, z ).toVar();
	z.addAssign( length( P_.sub( uO ) ).mul( .0003 ) );
	r_.get( 'P' ).assign( P_ );
	r_.get( 'rel' ).assign( vec3( p.sub( uO.xy ), z.sub( uO.z ) ) );

	return r_;

}, { q: 'vec2', ro: 'float', return: 'Cv' } );

export const cieczF = /*@__PURE__*/ Fn( ( [ P, ro ] ) => {

	const v = vec3( uO.sub( P ) ).toVar();
	const ds = float( length( v ) ).toVar();
	v.divAssign( ds );
	const fp = float( ds.mul( uPix ) ).toVar();
	const Kq = vec3( 0. ).toVar(), nq = vec3( 0., 0., 1. ).toVar(), fi = vec3( 1. ).toVar();
	const A = float( 0. ).toVar(), F0 = float( .02 ).toVar(), fk = float( 0. ).toVar();

	If( ro.greaterThan( .5 ), () => {

		const j = vec3( roJ( P.xy ) ).toVar();
		const e = float( j.x.sub( j.y ) ).toVar();
		const gb = float( hgt( P.xy, 0. ) ).toVar();
		const d = vec2( P.xy.sub( oRO ) ).toVar();
		const bt = float( osH( P.xy, gb ) ).toVar();
		A.assign( smoothstep( 0., .035, P.z.sub( bt ) ) );

		If( A.lessThanEqual( 0. ), () => {

			return vec4( 0. );

		} );

		F0.assign( .042 );
		Kq.assign( vec3( .0055, .0042, .0033 ) );
		const g = vec2( vec2( vn( d.mul( .21 ).add( uTm.mul( .021 ) ) ).sub( .5 ), vn( d.mul( .21 ).add( 9. ).sub( uTm.mul( .017 ) ) ).sub( .5 ) ).mul( .010 ) ).toVar();

		If( fp.lessThan( .04 ), () => {

			const q = vec2( d.div( 2.1 ) ).toVar();
			const ci = vec2( floor( q ) ).toVar();
			const h = float( h2( mod( ci, 512. ) ) ).toVar();

			If( h.greaterThan( .52 ), () => {

				const T0 = float( add( 5., h.mul( 13. ) ) ).toVar(), ph = float( fract( uTm.div( T0 ).add( h.mul( 7. ) ) ) ).toVar();
				const c = vec2( ci.add( .5 ).add( vec2( fract( h.mul( 53. ) ), fract( h.mul( 97. ) ) ).sub( .5 ).mul( .55 ) ) ).toVar();
				const x = vec2( q.sub( c ).mul( 2.1 ) ).toVar();
				const rr = float( length( x ) ).toVar(), rb = float( add( .05, mul( .16, fract( h.mul( 31. ) ) ) ).mul( smoothstep( 0., .55, ph ) ).mul( step( ph, .62 ) ) ).toVar();

				If( rr.lessThan( rb ), () => {

					g.assign( x.negate().div( max( rb, .01 ) ).mul( .95 ) );

				} ).ElseIf( ph.greaterThan( .62 ), () => {

					const w = float( ph.sub( .62 ).mul( T0 ).mul( .22 ) ).toVar();
					const s = float( rr.sub( w ) ).toVar();
					g.addAssign( x.div( max( rr, .02 ) ).mul( sin( s.mul( 34. ) ) ).mul( exp( s.negate().mul( s ).mul( 70. ) ) ).mul( .16 ).mul( smoothstep( 1., .7, ph ) ) );

				} );

			} );

		} );

		nq.assign( normalize( vec3( g.add( krg( d, fp ).mul( .5 ) ), 1. ) ) );
		fk.assign( mul( .85, smoothstep( .56, .78, vn( d.mul( .052 ).add( uTm.mul( .004 ) ) ).mul( .65 ).add( vn( d.mul( .17 ).add( 3. ) ).mul( .35 ) ) ) ).mul( sub( 1., smoothstep( .3, 2., fp ) ) ) );
		const th = float( add( 1.2, mul( 3.4, vn( d.mul( .24 ).add( vec2( uTm.mul( .012 ), 5. ) ) ) ) ).add( mul( 1.6, vn( d.mul( .75 ) ) ) ) ).toVar();
		fi.assign( mix( vec3( 1. ), vec3( .95 ).add( mul( .42, cos( mul( 6.28318, th.mul( vec3( .86, 1.08, 1.36 ) ).add( vec3( 0., .33, .67 ) ) ) ) ) ), fk ) );

	} ).Else( () => {

		const b = vec2( blR( P.xy ) ).toVar();
		const dp = float( blW().sub( b.x ) ).toVar();
		const bn = bool( ro.lessThan( - .5 ) ).toVar();
		const zn = vec3( 0. ).toVar();

		If( bn, () => {

			b.assign( bgR( P.xy ) );
			dp.assign( oBZ.sub( osH( P.xy, hgt( P.xy, 0. ) ) ) );
			b.y.assign( step( .05, b.y ) );
			zn.assign( bgZ( P.xy, dp ) );

		} );

		If( dp.lessThanEqual( 0. ).or( b.y.lessThan( .4 ) ), () => {

			return vec4( 0. );

		} );

		A.assign( smoothstep( 0., .022, dp ).mul( smoothstep( .4, .55, b.y ) ) );
		const md = vec3( .095, .071, .048 ).toVar();
		Kq.assign( mix( vec3( .150, .112, .074 ), md.mul( .85 ), exp( vec3( 5.5, 7., 10. ).negate().mul( dp ).mul( 2.2 ) ) ) );
		const rs_ = float( 0. ).toVar();

		If( bn, () => {

			Kq.assign( mix( vec3( .011, .0085, .0048 ), vec3( .052, .038, .020 ), exp( vec3( 3., 4.5, 8. ).negate().mul( dp ).mul( 2. ) ) ) );
			const d = vec2( P.xy.sub( oBG ) ).toVar();
			const s = float( vn( d.mul( .045 ).add( 60. ) ).mul( .46 ).add( vn( d.mul( .19 ).add( 5. ) ).mul( .22 ) ).add( vn( d.mul( .9 ) ).mul( .19 ) ).add( vn( d.mul( 4.1 ) ).mul( .13 ) ) ).toVar();
			rs_.assign( uRp.w.mul( smoothstep( - .02, .03, s.sub( .565 ).add( mul( .13, clamp( zn.y.add( mul( .5, zn.x ) ), 0., 1. ) ) ).add( mul( .10, uRp.w.sub( 1. ) ) ) ) ) );
			const zi = float( vn( P.xy.mul( 61. ) ).mul( sub( 1., smoothstep( .004, .02, fp ) ) ).add( mul( .5, smoothstep( .004, .02, fp ) ) ) ).toVar();
			Kq.assign( mix( Kq, vec3( .082, .135, .024 ).mul( add( .62, mul( .76, zi ) ) ), rs_ ) );
			fk.assign( float( - .72 ).mul( rs_ ) );

		} );

		const u = vec2( P.xy.sub( vec2( 1.1, .4 ).mul( uTm ).mul( .8 ) ) ).toVar();
		const w_ = vec2( uD_s( u.div( 3.1 ), 3. ).rg.mul( 2. ).sub( 1. ).mul( .5 ).add( uD_s( u.yx.div( 11. ), 3. ).rg.mul( 2. ).sub( 1. ).mul( .5 ) ) ).toVar();
		w_.mulAssign( mul( .016, uWi ).mul( smoothstep( 0., .12, dp ) ).mul( sub( 1., smoothstep( .1, .6, fp ).mul( .6 ) ) ) );
		const zl = float( smoothstep( 0., .05, uZi.w.mul( .86 ).sub( dp ).sub( mul( .20, vn( P.xy.mul( .55 ) ) ) ).sub( mul( .08, vn( P.xy.mul( 2.1 ) ) ) ).add( .02 ) ) ).toVar();
		const g_ = vec2( w_.add( krg( P.xy, fp ) ) ).toVar();

		If( zl.greaterThan( 0. ), () => {

			const k0 = vec4( uD_s( P.xy.div( 5.7 ), 4. ) ).toVar();
			const pr_ = float( smoothstep( .55, 1., sin( dp.mul( 130. ).add( mul( 3., vn( P.xy.mul( 1.7 ) ) ) ) ) ).mul( smoothstep( .16, .02, dp ) ).mul( sub( 1., smoothstep( .01, .06, fp ) ) ) ).toVar();
			const bi = float( smoothstep( .42, .68, vn( P.xy.mul( .9 ) ).mul( .6 ).add( vn( P.xy.mul( 3.7 ) ).mul( .4 ) ) ) ).toVar();
			const li = vec3( mix( vec3( .10, .115, .115 ), vec3( .46, .52, .55 ), clamp( add( .25, mul( .55, bi ) ).add( mul( .5, pr_ ) ).add( mul( .6, smoothstep( .6, .95, k0.b ) ) ), 0., 1. ) ) ).toVar();
			li.assign( mix( li, vec3( .82, .85, .90 ), smoothstep( .30, .62, uSw.mul( .9 ).add( mul( .5, vn( P.xy.mul( .13 ) ) ) ).sub( .12 ) ).mul( .9 ) ) );
			Kq.assign( mix( Kq, li, zl ) );
			g_.assign( mix( g_, uD_s( P.xy.div( 2.9 ), 1. ).rg.mul( 2. ).sub( 1. ).mul( .035 ), zl ) );
			fk.assign( mix( fk, float( - .40 ).sub( mul( .45, smoothstep( .30, .62, uSw ) ) ), zl ) );
			A.assign( mix( A, smoothstep( 0., .008, dp ).mul( smoothstep( .4, .55, b.y ) ), zl ) );

		} );

		nq.assign( normalize( vec3( g_.mul( sub( 1., mul( .9, rs_ ) ) ), 1. ) ) );

		If( bn, () => {

			const k = vec3( reflect( v.negate(), nq ) ).toVar();
			const q = vec2( P.xy.add( k.xy.div( max( k.z, .12 ) ).mul( 1.1 ) ) ).toVar();
			const z2 = vec3( bgZ( q, oBZ.sub( osH( q, hgt( q, 0. ) ) ) ) ).toVar();
			fk.assign( mix( fk, - .78, clamp( max( z2.x, z2.y ).add( mul( .35, z2.z ) ), 0., 1. ).mul( smoothstep( 1.2, .25, k.z ) ).mul( sub( 1., smoothstep( .04, .4, fp ).mul( .4 ) ) ) ) );

		} );

	} );

	const cs = float( clamp( dot( v, nq ), .02, 1. ) ).toVar();
	const Fr = float( F0.add( sub( 1., F0 ).mul( pow( sub( 1., cs ), 5. ) ) ).mul( add( 1., mul( 1.1, fk ) ) ) ).toVar();
	const rf = vec3( odb( P, reflect( v.negate(), nq ) ) ).toVar();
	const sh = float( sunSh( P.add( vec3( 0., 0., 2. ) ) ) ).toVar();
	const E = vec3( sunT( P.z ) ).toVar();
	const hh = vec3( normalize( v.add( uKs ) ) ).toVar();
	const sp = float( pow( max( dot( nq, hh ), 0. ), 900. ).mul( 24. ) ).toVar();

	return vec4( Kq.div( PI ).mul( E.mul( max( uKs.z, 0. ) ).mul( sh ).add( irr( P.z ) ).add( vec3( .017, .024, .036 ) ) ).add( rf.mul( Fr ).mul( fi ) ).add( E.mul( sh ).mul( sp ).mul( Fr ) ), A );

}, { P: 'vec3', ro: 'float', return: 'vec4' } );
